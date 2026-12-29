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
/**
 * A Korean line ending a sentence without punctuation, as Korean subtitles do: on a polite or plain
 * sentence ending (살고 있었어요, 나섰답니다, 할까, 그렇죠). Casual endings (-어, -지, -야) also join words
 * inside a sentence, so they don't count; the pause and length rules below end those lines.
 */
const KOREAN_SENTENCE_END = /[다요까죠]["'»”’)\]]*$/;
/** A line that starts its own: a dialogue turn (`- Gracias.`, with a hyphen, en dash or em dash) or a song line. */
const OWN_LINE = /^(?:[-–—]\s*\S|[♪♫])/;
const ENDS_WITH_ELLIPSIS = /(?:\.\.\.|…)$/;
const STARTS_WITH_ELLIPSIS = /^(?:\.\.\.|…)\s*/;
/** A speaker label at the start of a line: `(강태)`, `(아이1)`. Short, so a sentence in brackets stays. */
const SPEAKER_LABEL = /^\([^()\n]{1,20}\)\s*/;
/** A sound description: `[Music]`, `[풀벌레 울음]`. Not dialogue, wherever it is in a line. */
const SOUND = /\[[^[\]\n]*\]/g;

/** A pause this long between two cues (in seconds) ends a line: someone else speaks, or a new sentence starts. */
const PAUSE = 2;
/**
 * The longest line made by joining cues, in characters. A real sentence is rarely longer ("Berlin" episode
 * 1's longest is 240); past it, lines that never end a sentence (missing punctuation) would join on and on.
 */
const MAX_JOINED = 300;
/**
 * The same for a file with almost no sentence punctuation (YouTube's auto-captions): its lines are joined
 * into lines of about a sentence's length, since nothing says where sentences end.
 */
const MAX_JOINED_UNPUNCTUATED = 120;
/** Under this share of cues ending a sentence, a file counts as unpunctuated. */
const PUNCTUATED_SHARE = 0.1;

/** A line of dialogue, and what came before it. */
interface DialogueLine {
  text: string;
  /** A speaker label came before it: someone else is talking. */
  newSpeaker: boolean;
  /** Seconds since the previous cue ended, for a cue's first line; null for other lines, or without timings. */
  pause: number | null;
}

/** Whether `text` looks like a subtitle file: it has at least one timing line. */
export function looksLikeSubtitles(text: string): boolean {
  return TIMING_ANYWHERE.test(text);
}

function cleanLine(line: string): string {
  return line
    .replace(TAG, "")
    .replace(OVERRIDE, "")
    .replace(SOUND, "")
    .replace(/&(?:amp|lt|gt|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim();
}

/** A timing's time in seconds: `00:01:04,689` or `01:04.689`. */
function seconds(time: string): number {
  return time
    .replace(",", ".")
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0);
}

/** A timing line's start and end, in seconds. */
function cueTimes(timing: string): [number, number] {
  const [start, end] = timing.split("-->").map((part) => seconds(part.trim().split(/\s/)[0]));
  return [start, end];
}

/**
 * The dialogue lines of each cue, in order, without numbers, timings, formatting, sound descriptions or
 * speaker labels. A cue that is only a sound description ("[Music]") has no lines.
 */
function dialogueLines(text: string): DialogueLine[] {
  const lines: DialogueLine[] = [];
  let lastEnd: number | null = null;
  const blocks = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n[^\S\n]*\n/);
  for (const block of blocks) {
    const blockLines = block.split("\n");
    if (NON_CUE_BLOCK.test(blockLines[0]?.trim() ?? "")) continue;
    // Everything before the timing line is the cue's number or identifier.
    const timing = blockLines.findIndex((line) => TIMING.test(line));
    const dialogue = timing === -1 ? blockLines : blockLines.slice(timing + 1);
    const [start, end] = timing === -1 ? [null, null] : cueTimes(blockLines[timing]);
    let pause = start !== null && lastEnd !== null ? start - lastEnd : null;
    let newSpeaker = false;
    for (const line of dialogue) {
      let cleaned = cleanLine(line);
      if (SPEAKER_LABEL.test(cleaned)) {
        newSpeaker = true;
        cleaned = cleaned.replace(SPEAKER_LABEL, "");
      }
      // A lone number outside a cue is a cue number left over (a cue without its timing line).
      if (cleaned === "" || (timing === -1 && /^\d+$/.test(cleaned))) continue;
      lines.push({ text: cleaned, newSpeaker, pause });
      newSpeaker = false;
      pause = null;
    }
    if (end !== null) lastEnd = end;
  }
  return lines;
}

function endsSentence(line: string): boolean {
  return SENTENCE_END.test(line) || KOREAN_SENTENCE_END.test(line);
}

const length = (text: string) => [...text].length;

/**
 * The lines joined into sentences: a line joins the one before it until that one ends a sentence, someone
 * else speaks, the cues pause, or the joined line would get too long.
 */
function joinSentences(lines: DialogueLine[], maxJoined: number): string[] {
  const sentences: string[] = [];
  let current = "";
  for (const { text, newSpeaker, pause } of lines) {
    const tooLong = length(current) + 1 + length(text) > maxJoined;
    if (current === "") {
      current = text;
    } else if (!newSpeaker && !tooLong && STARTS_WITH_ELLIPSIS.test(text) && ENDS_WITH_ELLIPSIS.test(current)) {
      // "Y justo entonces..." + "...se fue la luz." is one sentence.
      current = `${current} ${text.replace(STARTS_WITH_ELLIPSIS, "")}`;
    } else if (newSpeaker || tooLong || (pause ?? 0) >= PAUSE || OWN_LINE.test(text) || endsSentence(current)) {
      sentences.push(current);
      current = text;
    } else {
      current = `${current} ${text}`;
    }
  }
  if (current !== "") sentences.push(current);
  return sentences;
}

/** Whether almost no lines end a sentence, as in YouTube's auto-captions. */
function unpunctuated(lines: DialogueLine[]): boolean {
  return lines.filter((line) => endsSentence(line.text)).length < lines.length * PUNCTUATED_SHARE;
}

/**
 * The dialogue of a subtitle file, one sentence per line: without the cue numbers, timing lines, .vtt
 * headers and notes, formatting tags (`<i>`), override codes (`{\an8}`), sound descriptions (`[Music]`)
 * and speaker labels (`(강태)`). Everything else is kept, on-screen text and song lines included. A
 * dialogue turn (`- Gracias.`), a new speaker and a song line start their own line, and so does a line
 * after a pause. Without sentence punctuation (auto-captions), lines are joined to about a sentence's length.
 */
export function cleanSubtitles(text: string): string {
  const lines = dialogueLines(text);
  return joinSentences(lines, unpunctuated(lines) ? MAX_JOINED_UNPUNCTUATED : MAX_JOINED).join("\n");
}
