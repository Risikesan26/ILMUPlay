# Connected Studio

The Connected Studio page joins the Wau Adventure game on ILMUplay Go with the Studio web app and the ILMU Mentor backend.

**Architecture.** ILMUplay Go (the phone) is the only device where the game runs. ILMUplay Studio (the laptop) is the coding workspace with contextual learning support: mission brief, an interactive concept toy beside the editor, Blocks/Text editors, optional ILMU Mentor hints, and the Run Code action that sends the student's code to the connected phone. There is no standalone laptop gameplay — every game CTA routes to `/connect`.

## Discovery learning (touch it, change it, see what happens)

Learning happens through play while the student debugs — never as lessons,
stages, quizzes, or challenges:

- **Discovery toy** — a tappable mini-scene beside the editor that mirrors
  the mission's actual buggy mechanic:
  - Mission 1 (variables): tap coins and watch the score box — with the
    bug, every coin adds 0 and the score refuses to move.
  - Mission 2 (operators): hold ↑/↓ and fly the kite on the screen's
    y-axis (negative = up).
  - Mission 3 (conditions): flip `isColliding` / `shielded` switches and
    watch the crash gate open or stay shut.
  - Mission 4 (loops): press +/− and watch that many obstacles appear,
    with the live `i < N` code chip.
  - Mission 5 (functions): fire the superpower button and watch the
    ability activate.
- **Optional hint** — one line, revealed only when the student taps the
  `?` button.
- The "this line is in your code →" bridge under every toy highlights the
  exact buggy line in the editor, so the toy always connects to the real
  debugging task.

Nothing blocks the editor: the student can fix the bug without touching
the toy, and the hint is optional. Learning analytics still record hints
and debug attempts per concept (`src/lib/learning-analytics.tsx`, shown
on **my-stuff**) — never bug counts as knowledge.

Content is data: `src/lib/lesson-content.ts` defines the schema and
`src/lib/lessons.ts` holds the five missions' entries. New concepts are
added without touching the rendering components.

## Relay extensions

The session relay (`/api/go-session`) keeps every existing action and adds:

- `learning` (Studio → Go) — a learning event (hint used, debug attempt).
  Phone `state` polls drain the event queue so Go's analytics mirror what
  happened on the laptop.

Role enforcement matches the original protocol: only Go may report
results; only Studio may submit code.

## The paired flow

1. Run Studio and Mentor on the laptop. Keep the phone on the same trusted Wi-Fi.
2. Open `/connect` on the laptop. Create a connection code.
3. Open Go, choose **Connect Studio**, and enter the code. Enter the laptop's Studio address if Go asks for it. If iOS asks, allow local network access.
4. Play Wau Adventure on the phone until the bug report stops the game. Studio opens the mission: the brief, the code editor, and the concept toy beside it. The student plays the toy, follows the code link, edits the code, and chooses **Run Code** — nothing has to be read or completed first.
5. Go runs the mission's existing gameplay tests with the submitted code. An unsuccessful edit leaves the game paused and Studio shows the failed-test feedback. A passing program is applied and saved on Go, and the game offers to replay or move to the next mission.

The code is single use and expires after ten minutes. Pairing sessions live in the Studio server process for up to two hours. A server restart requires a new code. Completed missions and their code are stored on Go.

## Connection states

Studio and Go poll `/api/go-session` (`action: "state"`); the phone's polls double as its heartbeat. The relay reports:

- `connected` — the phone is paired and answering (heartbeat within 8 s). The shell and the connect page show a green "Go connected" indicator.
- `paired` without `connected` — the phone paired but stopped answering. Studio shows "Go is not responding", keeps the mission open, and disables Run Code. The student's editor draft is preserved (sessionStorage, keyed by the mission's deterministic bug id) so reconnecting loses no work.
- Neither — no phone paired yet; Studio shows the pairing code.

Go identifies each discovered bug deterministically (`wau-adventure:<missionId>`), so a phone that reconnects re-opens the same mission and the student's saved draft in Studio is reused. Run Code never reports success unless the phone has received the draft, validated it, and reported a result.

Each session is isolated by two independent tokens (studio + phone). A code pairs exactly one phone and cannot be reused; one student's code cannot reach another student's session.

## Run locally

From this repository, run `npm ci`. Install the Python dependencies in `ilmu-mentor/requirements.txt`, then start Mentor from that directory with:

```sh
python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
```

From the Studio root:

```sh
ILMU_MENTOR_URL=http://127.0.0.1:8008 npm run dev -- --hostname 0.0.0.0 --port 3100
```

Use `http://127.0.0.1:3100/connect` on the laptop. For an iOS review build, set `VITE_STUDIO_URL` when running `npm run cap:sync` in Go, then build and run the Xcode project. For local plain HTTP with an IP address, allow only the specific Studio IP in the iOS development plist. The setup guide uses port 3100 on the laptop.

The Mentor server uses retrieval-grounded hints when no LLM key is configured. Its paired requests use Go's live mission title, objective, expected and observed behaviour, and current Studio code. To enable model-generated hints, configure the backend credentials on the server using `ilmu-mentor/README.md`.

## Tests

- `studio/scripts/e2e-session.mts` — session relay protocol against a running Studio server (pair, open, submit, result, heartbeat, isolation, reconnect, disconnect).
- `studio/scripts/e2e-ui.mts` — Studio UI in a real browser: CTAs route to `/connect`, removed routes 404, no gameplay canvas or keyboard instructions, pairing code shown.
- `scripts/e2e-go.mjs` — Go console in a real browser: boots, touch controls work, keyboard does not steer, pairing modal intact.

For a hosted version, use HTTPS, move the pairing state to shared storage with expiry, and rate-limit creating and redeeming codes. The same six-character flow can then work off the local Wi-Fi.
