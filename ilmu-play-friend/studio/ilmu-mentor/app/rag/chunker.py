"""Document chunking: splits markdown knowledge-base docs into teachable chunks.

Chunks follow markdown headings so each chunk is a self-contained teaching
unit, e.g. "Common collision bugs" with its examples. Fenced code blocks are
kept intact inside their chunk.
"""

import re
from dataclasses import dataclass
from pathlib import Path

TOPIC_TAG = re.compile(r"#\s*(.+)")


@dataclass
class DocumentChunk:
    chunk_id: str
    source_doc: str   # file name, e.g. "variables.md"
    concept: str      # topic, e.g. "Variables"
    title: str        # section heading, e.g. "Common variable mistakes"
    text: str


def _split_by_headings(text: str) -> list[tuple[str, str]]:
    """Return (heading, body) pairs. Body keeps everything until the next heading."""
    lines = text.splitlines()
    sections: list[tuple[str, list[str]]] = [("", [])]
    for line in lines:
        if line.startswith("## ") or line.startswith("# "):
            sections.append((line.lstrip("# ").strip(), []))
        else:
            sections[-1][1].append(line)
    return [(heading, "\n".join(body).strip()) for heading, body in sections if heading or body]


def _split_long_section(heading: str, body: str, max_chars: int) -> list[str]:
    """Split a body longer than max_chars on blank lines, keeping paragraphs together."""
    if len(body) <= max_chars:
        return [body]
    paragraphs = [p for p in re.split(r"\n\s*\n", body) if p.strip()]
    parts: list[str] = []
    current: list[str] = []
    size = 0
    for para in paragraphs:
        # a single oversized paragraph (e.g. long code) is kept whole
        if size + len(para) > max_chars and current:
            parts.append("\n\n".join(current))
            current, size = [], 0
        current.append(para)
        size += len(para) + 2
    if current:
        parts.append("\n\n".join(current))
    return parts


def chunk_markdown_file(path: Path) -> list[DocumentChunk]:
    raw = path.read_text(encoding="utf-8")
    m = TOPIC_TAG.match(raw)
    concept = m.group(1).strip() if m else path.stem.replace("_", " ").title()
    chunks: list[DocumentChunk] = []
    for heading, body in _split_by_headings(raw):
        if not body:
            continue  # document title line carries no content
        for part in _split_long_section(heading, body, max_chars=1200):
            text = f"## {heading}\n\n{part}".strip() if heading else part
            chunks.append(
                DocumentChunk(
                    chunk_id=f"{path.stem}:{len(chunks)}",
                    source_doc=path.name,
                    concept=concept,
                    title=heading or concept,
                    text=text,
                )
            )
    return chunks


def load_knowledge_base(docs_dir: Path) -> list[DocumentChunk]:
    chunks: list[DocumentChunk] = []
    for file in sorted(docs_dir.glob("*.md")):
        chunks.extend(chunk_markdown_file(file))
    return chunks
