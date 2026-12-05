"""Session-scoped learning context for the adaptive hint system.

NOT persistent and NOT a student profile: the context lives for the length
of one pairing session (keyed by the studio session token the frontend
passes as ``sessionKey``) and expires with it. A new session starts from a
clean slate — this is the intended lifecycle: temporary learning context,
no accounts, no long-term memory.

The store tracks what the mentor needs to adapt hints within a session:
failed attempts, repeated mistakes, hints already given (level + text),
whether the student improved after a hint, and whether the mission was
solved (independently or with guidance).
"""

import threading
import time
from dataclasses import dataclass, field

# The pairing session lives ~2h server-side; match it so the mentor context
# dies with the session, never later.
_TTL_SECONDS = 2 * 60 * 60
_MAX_HINTS = 12
_MAX_CODE_SNAPSHOTS = 3

@dataclass
class HintRecord:
    level: int
    text: str
    mission: str
    attempts_before: int


@dataclass
class SessionContext:
    created_at: float = field(default_factory=time.time)
    last_active: float = field(default_factory=time.time)
    mission: str | None = None
    concept: str | None = None
    failed_attempts: int = 0
    total_attempts: int = 0
    last_code: str | None = None
    recent_codes: list[str] = field(default_factory=list)
    hints: list[HintRecord] = field(default_factory=list)
    solved: bool = False
    solved_after_hint: bool | None = None  # None = solved without hints
    # set by note_attempt when a new code differs from the last; cleared by
    # note_hint so each hint starts a fresh improvement window
    _changed_since_hint: bool = field(default=False, repr=False)

    def repeated_mistake(self) -> bool:
        """Same wrong code submitted more than once (ignoring whitespace)."""
        if len(self.recent_codes) < 2:
            return False
        normalized = ["".join(c.split()) for c in self.recent_codes]
        last = normalized[-1]
        return normalized.count(last) >= 2

    def improved_after_hint(self) -> bool | None:
        """Did the code change after the last hint? (None: no hint yet.)

        Improvement proxy: a new code snapshot appeared after the last hint
        (tracked by ``_changed_since_hint``), or the mission got solved.
        """
        if not self.hints:
            return None
        if self.solved:
            return True
        return self._changed_since_hint


class SessionContextStore:
    """Thread-safe TTL map of session key -> SessionContext."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._contexts: dict[str, SessionContext] = {}

    def _purge(self) -> None:
        now = time.time()
        stale = [k for k, ctx in self._contexts.items() if now - ctx.last_active > _TTL_SECONDS]
        for key in stale:
            del self._contexts[key]

    def get(self, key: str | None) -> SessionContext | None:
        if not key:
            return None
        with self._lock:
            self._purge()
            ctx = self._contexts.get(key)
            if ctx:
                ctx.last_active = time.time()
            return ctx

    def ensure(self, key: str | None) -> SessionContext:
        """Get or create the context for a key (never persists past TTL)."""
        if not key:
            return SessionContext()  # anonymous: a throwaway context
        with self._lock:
            self._purge()
            ctx = self._contexts.get(key)
            if ctx is None:
                ctx = SessionContext()
                self._contexts[key] = ctx
            ctx.last_active = time.time()
            return ctx

    def note_attempt(self, key: str | None, *, mission: str | None, concept: str | None,
                     code: str | None, passed: bool | None = None) -> SessionContext:
        """Record a code submission attempt (from the workbench's submit)."""
        ctx = self.ensure(key)
        if mission:
            ctx.mission = mission
        if concept:
            ctx.concept = concept
        if passed is not None:
            ctx.total_attempts += 1
            if not passed:
                ctx.failed_attempts += 1
            if passed:
                ctx.solved = True
                ctx.solved_after_hint = bool(ctx.hints) if ctx.hints else None
        if code is not None and code != ctx.last_code:
            if ctx.last_code is not None:
                ctx._changed_since_hint = True
            ctx.last_code = code
            ctx.recent_codes.append(code)
            if len(ctx.recent_codes) > _MAX_CODE_SNAPSHOTS:
                ctx.recent_codes.pop(0)
        return ctx

    def note_hint(self, key: str | None, level: int, text: str, mission: str | None) -> SessionContext:
        ctx = self.ensure(key)
        if mission:
            ctx.mission = mission
        ctx.hints.append(HintRecord(level=level, text=text[:400], mission=mission or "",
                                     attempts_before=ctx.total_attempts))
        if len(ctx.hints) > _MAX_HINTS:
            ctx.hints.pop(0)
        ctx._changed_since_hint = False
        return ctx

    def reset(self, key: str) -> None:
        with self._lock:
            self._contexts.pop(key, None)


_store: SessionContextStore | None = None


def get_session_context_store() -> SessionContextStore:
    global _store
    if _store is None:
        _store = SessionContextStore()
    return _store


# ---------------------------------------------------------------------------
# Adaptive hint-level selection.
#
# Scoring, not a blind 1 -> 2 -> 3 sequence: the level rises when the
# observed behaviour says the student needs more, and never reveals more
# than the struggle justifies.
# ---------------------------------------------------------------------------

def select_hint_level(ctx: SessionContext | None) -> int:
    if ctx is None or not ctx.hints and ctx.failed_attempts <= 1:
        # Fresh session, minor struggle: gentle guidance.
        return 1

    hints_given = len(ctx.hints)
    failed = ctx.failed_attempts
    repeated = bool(ctx and ctx.repeated_mistake())
    improved = ctx.improved_after_hint() if ctx else None

    # Level 3 signals: hints are not landing, or the same wrong code keeps
    # coming back across many attempts.
    if hints_given >= 2 and improved is not True:
        return 3
    if failed >= 4 and repeated:
        return 3
    if hints_given >= 1 and repeated:
        return 3

    # Level 2 signals: repeated failure or a hint that didn't change the code.
    if failed >= 2:
        return 2
    if hints_given >= 1 and improved is False:
        return 2
    if hints_given >= 2:
        return 2

    return 1
