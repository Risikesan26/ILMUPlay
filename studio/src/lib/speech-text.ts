/**
 * Natural spoken-text cleanup for ILMU Mentor TTS.
 * Turns code operators, camelCase identifiers, and markdown punctuation into
 * smooth, natural words so neural (and fallback browser) voices sound human.
 */

export function prepareForSpeech(raw: string): string {
  let text = raw.trim();
  if (!text) return "";

  // Strip markdown links, emphasis, code fences, and headings
  text = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_#]+/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ");

  // Turn common code & game symbols into spoken phrasing
  text = text
    .replace(/\b1\s*[×x]\b/gi, "one time")
    .replace(/\b(\d+)\s*×/g, "$1 times")
    .replace(/\s*—\s*|\s*–\s*/g, ", ")
    .replace(/\+=/g, " plus equals ")
    .replace(/-=/g, " minus equals ")
    .replace(/===/g, " equals ")
    .replace(/!==/g, " does not equal ")
    .replace(/==/g, " equals ")
    .replace(/!=/g, " does not equal ")
    .replace(/<=/g, " is less than or equal to ")
    .replace(/>=/g, " is greater than or equal to ")
    .replace(/&&/g, " and ")
    .replace(/\|\|/g, " or ")
    .replace(/!([A-Za-z_]\w*)/g, "not $1")
    .replace(/\b([A-Za-z_]\w*)\s*<\s*(\d+)/g, "$1 is less than $2")
    .replace(/\b([A-Za-z_]\w*)\s*>\s*(\d+)/g, "$1 is greater than $2")
    .replace(/\b-speed\b/g, "minus speed")
    .replace(/\b-maxStep\b/g, "minus max step")
    .replace(/\bdy\b/g, "d y")
    .replace(/\bJS\b/g, "JavaScript");

  // Break camelCase code identifiers into natural spoken words (e.g. shieldActive -> shield active)
  text = text.replace(/\b([a-z]+)([A-Z][a-z]+(?:[A-Z][a-z]+)*)\b/g, (_, head: string, tail: string) => {
    const parts = tail.replace(/([A-Z])/g, " $1").trim().toLowerCase();
    return `${head} ${parts}`;
  });

  // Clean stray code punctuation & extra spaces
  text = text
    .replace(/[{}[\];]/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
