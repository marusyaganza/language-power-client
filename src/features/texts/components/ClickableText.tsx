import { memo, useId, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { comparableWord } from "../lib/savedWords";
import { splitText, type Paragraph } from "../lib/textTokens";
import classes from "./ClickableText.module.css";

interface ClickableTextProps {
  body: string;
  /** A word was clicked, or chosen with Enter: its text and its position in `body`. Keep it stable (useCallback). */
  onWord: (text: string, start: number) => void;
  /** The vocabulary's words, from `savedWordSet`: these get marked. Keep it stable (useMemo). */
  saved: ReadonlySet<string>;
  /** Whether the marks show. Turning them on and off changes one class, so no word re-renders. */
  marksShown: boolean;
}

/**
 * The text with every word clickable. Built for long texts (an episode's subtitles has thousands of
 * words): split once, paragraphs memoised so nothing re-renders while the panel opens and closes, and one
 * click and key handler on the container instead of one per word. The words are one Tab stop: the arrow
 * keys move between them (a roving tabindex, changed in the DOM directly so moving re-renders nothing).
 */
export const ClickableText = memo(function ClickableText({
  body,
  onWord,
  saved,
  marksShown,
}: ClickableTextProps) {
  const paragraphs = useMemo(() => splitText(body), [body]);
  const container = useRef<HTMLDivElement>(null);
  const savedNote = useId();

  function wordAt(target: EventTarget): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>("[data-start]") : null;
  }

  /** Makes `word` the text's one Tab stop. */
  function makeTabStop(word: HTMLElement) {
    container.current?.querySelector<HTMLElement>('[data-start][tabindex="0"]')?.setAttribute("tabindex", "-1");
    word.setAttribute("tabindex", "0");
  }

  function open(word: HTMLElement) {
    makeTabStop(word);
    onWord(word.textContent ?? "", Number(word.dataset.start));
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const word = wordAt(event.target);
    // Selecting text to copy it isn't a click on a word.
    if (!word || !window.getSelection()?.isCollapsed) return;
    open(word);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const word = wordAt(event.target);
    if (!word) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open(word);
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    const next = container.current?.querySelector<HTMLElement>(`[data-index="${Number(word.dataset.index) + step}"]`);
    if (!next) return;
    event.preventDefault();
    makeTabStop(next);
    next.focus();
  }

  return (
    <>
      {/* What a screen reader says after a saved word, marks shown or not. */}
      <span id={savedNote} hidden>
        In your vocabulary
      </span>
      {/* The words inside are the focusable, keyboard-operable parts; the container only delegates their events. */}
      {/* eslint-disable-next-line jsx-a11y-x/no-static-element-interactions */}
      <div
        ref={container}
        className={marksShown ? `${classes.text} ${classes.marked}` : classes.text}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {paragraphs.map((paragraph) => (
          <ParagraphView key={paragraph.key} paragraph={paragraph} saved={saved} savedNote={savedNote} />
        ))}
      </div>
    </>
  );
});

interface ParagraphViewProps {
  paragraph: Paragraph;
  saved: ReadonlySet<string>;
  /** The id of the "In your vocabulary" note. */
  savedNote: string;
}

const ParagraphView = memo(function ParagraphView({ paragraph, saved, savedNote }: ParagraphViewProps) {
  return (
    <span>
      {paragraph.tokens.map((token, i) => {
        if (token.kind !== "word") return token.text;
        const isSaved = saved.has(comparableWord(token.text));
        return (
          <span
            key={i}
            className={classes.word}
            data-start={token.start}
            data-index={token.index}
            data-saved={isSaved || undefined}
            aria-describedby={isSaved ? savedNote : undefined}
            tabIndex={token.index === 0 ? 0 : -1}
          >
            {token.text}
          </span>
        );
      })}
    </span>
  );
});
