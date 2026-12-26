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
      '1\n00:00:01,000 --> 00:00:02,000\nDijo: "Ya voy."\n\n2\n00:00:02,000 --> 00:00:03,000\n(Risas.)\nOtra frase';
    expect(cleanSubtitles(srt)).toBe('Dijo: "Ya voy."\n(Risas.)\nOtra frase');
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
