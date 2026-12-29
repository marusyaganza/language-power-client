import { describe, expect, it } from "vitest";
import { cleanSubtitles, looksLikeSubtitles } from "./subtitles";

// Made-up dialogue in the formats real files use.
const SRT = `1
00:00:01,000 --> 00:00:03,500
- ¿Has traído las llaves?
- Claro.

2
00:00:04,000 --> 00:00:06,250
<i>Hay días que empiezan</i>

3
00:00:06,250 --> 00:00:08,000
<i>con una mala noticia.</i>

4
00:00:08,500 --> 00:00:11,000
<i>La primera llegó
a las ocho de la mañana,</i>

5
00:00:11,000 --> 00:00:12,000
{\\an8}pero no fue la última.

6
00:00:13,000 --> 00:00:14,000
EL GRAN HOTEL
`;

describe("looksLikeSubtitles", () => {
  it("recognises .srt and .vtt timing lines", () => {
    expect(looksLikeSubtitles(SRT)).toBe(true);
    expect(
      looksLikeSubtitles("WEBVTT\n\n00:01.000 --> 00:04.000 align:start\nHola"),
    ).toBe(true);
  });

  it("leaves other texts alone", () => {
    expect(looksLikeSubtitles("Son las 10:30 y llego tarde.\n- Vale --> nos vemos")).toBe(false);
  });
});

describe("cleanSubtitles", () => {
  it("keeps only the dialogue, one sentence per line", () => {
    expect(cleanSubtitles(SRT)).toBe(
      [
        "- ¿Has traído las llaves?",
        "- Claro.",
        "Hay días que empiezan con una mala noticia.",
        "La primera llegó a las ocho de la mañana, pero no fue la última.",
        "EL GRAN HOTEL",
      ].join("\n"),
    );
  });

  it("starts a new line for each dialogue turn, even mid-sentence", () => {
    const srt = "1\n00:00:01,000 --> 00:00:02,000\n- Si tú quieres\n– No quiero\n— Vale";
    expect(cleanSubtitles(srt)).toBe("- Si tú quieres\n– No quiero\n— Vale");
  });

  it("joins a sentence that an ellipsis carries over to the next cue", () => {
    const srt =
      "1\n00:00:01,000 --> 00:00:02,000\nY justo entonces...\n\n2\n00:00:02,000 --> 00:00:03,000\n...se fue la luz.";
    expect(cleanSubtitles(srt)).toBe("Y justo entonces... se fue la luz.");
  });

  it("ends a sentence at a closing quote or bracket after the punctuation", () => {
    const srt =
      '1\n00:00:01,000 --> 00:00:02,000\nDijo: "Ya voy."\n\n2\n00:00:02,000 --> 00:00:03,000\nLlegó tarde (otra vez.)\nOtra frase';
    expect(cleanSubtitles(srt)).toBe('Dijo: "Ya voy."\nLlegó tarde (otra vez.)\nOtra frase');
  });

  it("removes tags of every kind and decodes entities", () => {
    const srt = `1
00:00:01,000 --> 00:00:02,000
<font color="#ffff00">Tom</font> &amp; <b>Jerry</b>: 2 &lt; 3.`;
    expect(cleanSubtitles(srt)).toBe("Tom & Jerry: 2 < 3.");
  });

  it("keeps angle brackets that aren't tags", () => {
    expect(cleanSubtitles("1\n00:00:01,000 --> 00:00:02,000\nSi a < b > c, ganamos.")).toBe("Si a < b > c, ganamos.");
  });

  it("keeps song lines, one to a line, apart from the text around them", () => {
    const srt = [
      "1\n00:00:01,000 --> 00:00:02,000\nCAFÉ LA LUNA",
      "2\n00:00:02,000 --> 00:00:04,000\n<i>♪ Canto bajo la lluvia ♪</i>\n<i>♪ y nadie me ve ♪</i>",
      "3\n00:00:04,000 --> 00:00:05,000\n¿Cerramos ya?",
    ].join("\n\n");
    expect(cleanSubtitles(srt).split("\n")).toEqual([
      "CAFÉ LA LUNA",
      "♪ Canto bajo la lluvia ♪",
      "♪ y nadie me ve ♪",
      "¿Cerramos ya?",
    ]);
  });

  it("reads .vtt: header, notes, styles, cue identifiers, settings and inline timestamps", () => {
    const vtt = `WEBVTT
Kind: captions

NOTE made up for a test

STYLE
::cue { color: yellow }

intro
00:01.000 --> 00:04.000 align:start position:10%
<v Ana>Buenos <00:02.000><c.yellow>días</c>, señor.

00:00:04.500 --> 00:00:06.000
¿Cómo está?`;
    expect(cleanSubtitles(vtt)).toBe("Buenos días, señor.\n¿Cómo está?");
  });

  it("handles Windows line endings, a byte order mark and extra blank lines", () => {
    const srt =
      "\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nHola,\r\n\r\n\r\n" +
      "2\r\n00:00:02,000 --> 00:00:03,000\r\nqué tal.\r\n";
    expect(cleanSubtitles(srt)).toBe("Hola, qué tal.");
  });

  it("drops a cue number left without its timing line", () => {
    expect(cleanSubtitles("Hola.\n\n12\n\nAdiós.")).toBe("Hola.\nAdiós.");
  });
});

/** An .srt file of these cues, one second each, back to back; a cue's lines are split at "|". */
function srtOf(...cues: string[]): string {
  const time = (s: number) => `00:00:${String(s).padStart(2, "0")},000`;
  return cues.map((cue, i) => `${i + 1}\n${time(i)} --> ${time(i + 1)}\n${cue.split("|").join("\n")}`).join("\n\n");
}

describe("cleanSubtitles: labels, sounds and files without punctuation", () => {
  it("removes sound descriptions in square brackets, and cues that are only that", () => {
    expect(cleanSubtitles(srtOf("[Music]", "[door creaks] Who's there?", "[바람 소리]|[개 짖는 소리]"))).toBe(
      "Who's there?",
    );
  });

  it("removes a speaker label, and starts a new line for the new speaker", () => {
    // Korean subtitles have no full stops, and these lines don't end a sentence: only the label ends the line.
    expect(cleanSubtitles(srtOf("(민수)|우리 내일", "(지아)|비가 오면"))).toBe("우리 내일\n비가 오면");
  });

  it("keeps a sentence in brackets at the start of a line, which is too long to be a label", () => {
    const line = "(Esto lo dijo mucho más tarde, en la cena.) Nadie lo creyó.";
    expect(cleanSubtitles(srtOf(line))).toBe(line);
  });

  it("ends a Korean line on a sentence ending, and joins one on a joining ending", () => {
    expect(cleanSubtitles(srtOf("옛날 어느 마을에", "작은 고양이가 살았어요", "고양이는 배가 고파서", "밥을 찾았답니다"))).toBe(
      "옛날 어느 마을에 작은 고양이가 살았어요\n고양이는 배가 고파서 밥을 찾았답니다",
    );
  });

  it("starts a new line after a pause of two seconds", () => {
    const srt = "1\n00:00:01,000 --> 00:00:02,000\nY entonces\n\n2\n00:00:04,000 --> 00:00:05,000\notra cosa";
    expect(cleanSubtitles(srt)).toBe("Y entonces\notra cosa");
    expect(cleanSubtitles(srt.replace("00:00:04,000", "00:00:03,900"))).toBe("Y entonces otra cosa");
  });

  it("joins a file without sentence punctuation into lines of at most 120 characters", () => {
    const cues = Array.from({ length: 40 }, (_, i) => `this is caption number ${i} and it goes on`);
    const lines = cleanSubtitles(srtOf(...cues)).split("\n");
    expect(lines.length).toBeGreaterThan(10);
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(120);
    expect(lines.join(" ")).toBe(cues.join(" "));
  });

  it("never joins lines past 300 characters, even in a punctuated file", () => {
    const sentences = Array.from({ length: 20 }, (_, i) => `Frase número ${i}.`);
    const run = Array.from({ length: 20 }, (_, i) => `una parte larga número ${i} de algo sin fin`);
    const lines = cleanSubtitles(srtOf(...sentences, ...run)).split("\n");
    expect(lines.slice(0, 20)).toEqual(sentences);
    expect(Math.max(...lines.map((line) => [...line].length))).toBeLessThanOrEqual(300);
    expect(lines.length).toBeGreaterThan(21);
  });
});
