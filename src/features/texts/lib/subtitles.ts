// Turning a pasted subtitle file (.srt, .vtt) into a script: dialogue only, one sentence per line.

/** A cue's timing line: `00:00:38,958 --> 00:00:41,458` (.srt), or `00:38.958 --> …` and settings (.vtt). */
const TIMING = /^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{3}\s*-->\s*(?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{3}/;
const TIMING_ANYWHERE = new RegExp(TIMING.source.slice(1), "m");

/** .vtt blocks that hold no dialogue. */
const NON_CUE_BLOCK = /^(?:WEBVTT|NOTE|STYLE|REGION)\b/;

/** `<i>`, `</i>`, `<font color="…">`, `<c.yellow>`, `<v Speaker>`, and .vtt's inline `<00:00:01.000>`. */
const TAG = /<\/?[a-zA-Z0-9][^<>\n]*>/g;
/** Override codes in braces: `{\an8}`, `{\i1}`. */
const OVERRIDE = /\{\\[^}\n]*\}/g;
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " " };

/** A line ending a sentence, perhaps with a closing quote or bracket after the punctuation, or a song line. */
const SENTENCE_END = /(?:[.!?…]["'»”’)\]]*|[♪♫])$/;
/** A line that starts its own: a dialogue turn (`- Gracias.`, with a hyphen, en dash or em dash) or a song line. */
const OWN_LINE = /^(?:[-–—]\s*\S|[♪♫])/;
const ENDS_WITH_ELLIPSIS = /(?:\.\.\.|…)$/;
const STARTS_WITH_ELLIPSIS = /^(?:\.\.\.|…)\s*/;

/** Whether `text` looks like a subtitle file: it has at least one timing line. */
export function looksLikeSubtitles(text: string): boolean {
  return TIMING_ANYWHERE.test(text);
}

function cleanLine(line: string): string {
  return line
    .replace(TAG, "")
    .replace(OVERRIDE, "")
    .replace(/&(?:amp|lt|gt|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim();
}

/** The dialogue lines of each cue, in order, without numbers, timings or formatting. */
function dialogueLines(text: string): string[] {
  const lines: string[] = [];
  const blocks = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n[^\S\n]*\n/);
  for (const block of blocks) {
    const blockLines = block.split("\n");
    if (NON_CUE_BLOCK.test(blockLines[0]?.trim() ?? "")) continue;
    // Everything before the timing line is the cue's number or identifier.
    const timing = blockLines.findIndex((line) => TIMING.test(line));
    const dialogue = timing === -1 ? blockLines : blockLines.slice(timing + 1);
    for (const line of dialogue) {
      const cleaned = cleanLine(line);
      // A lone number outside a cue is a cue number left over (a cue without its timing line).
      if (cleaned !== "" && !(timing === -1 && /^\d+$/.test(cleaned))) lines.push(cleaned);
    }
  }
  return lines;
}

/** The lines joined into sentences: a line joins the one before it until that one ends a sentence. */
function joinSentences(lines: string[]): string[] {
  const sentences: string[] = [];
  let current = "";
  for (const line of lines) {
    if (current === "") {
      current = line;
    } else if (STARTS_WITH_ELLIPSIS.test(line) && ENDS_WITH_ELLIPSIS.test(current)) {
      // "Y justo entonces..." + "...se fue la luz." is one sentence.
      current = `${current} ${line.replace(STARTS_WITH_ELLIPSIS, "")}`;
    } else if (OWN_LINE.test(line) || SENTENCE_END.test(current)) {
      sentences.push(current);
      current = line;
    } else {
      current = `${current} ${line}`;
    }
  }
  if (current !== "") sentences.push(current);
  return sentences;
}

/**
 * The dialogue of a subtitle file, one sentence per line: without the cue numbers, timing lines, .vtt
 * headers and notes, formatting tags (`<i>`) and override codes (`{\an8}`). Everything else is kept,
 * on-screen text and song lines included. A dialogue turn (`- Gracias.`) and a song line start their own line.
 */
export function cleanSubtitles(text: string): string {
  return joinSentences(dialogueLines(text)).join("\n");
}
