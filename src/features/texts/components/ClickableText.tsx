import { memo, useEffect, useId, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { savedPositions, type SavedNames } from "../lib/savedWords";
import { firstWhere, indexWords, phraseBetween, type Phrase, type PhraseSelection } from "../lib/selection";
import { splitText, type Paragraph } from "../lib/textTokens";
import classes from "./ClickableText.module.css";

interface ClickableTextProps {
  body: string;
  /** A word was clicked, or chosen with Enter: its text and its position in `body`. Keep it stable (useCallback). */
  onWord: (text: string, start: number) => void;
  /** The vocabulary's words and phrases, from `savedNames`: these get marked. Keep it stable (useMemo). */
  saved: SavedNames;
  /** Whether the marks show. Turning them on and off changes one class, so no word re-renders. */
  marksShown: boolean;
  /**
   * The words selected changed: a phrase, why it can't be one, or nothing (one word or none). From the
   * browser's selection (mouse, touch) or the keyboard's range. Keep it stable (useCallback).
   */
  onSelection: (selection: PhraseSelection | null) => void;
  /** Enter on the keyboard's range of words. Keep it stable (useCallback). */
  onPhrase: (phrase: Phrase) => void;
}

/**
 * The text with every word clickable. Built for long texts (an episode's subtitles has thousands of
 * words): split once, paragraphs memoised so nothing re-renders while the panel opens and closes, and one
 * click and key handler on the container instead of one per word. The words are one Tab stop: the arrow
 * keys move between them (a roving tabindex, changed in the DOM directly so moving re-renders nothing).
 *
 * Phrases: a selection made with the mouse or a finger is extended to whole words. From the keyboard,
 * Shift+Arrow extends a range from the focused word, marked in the DOM directly too; Enter opens it and
 * Escape clears it.
 */
export const ClickableText = memo(function ClickableText({
  body,
  onWord,
  saved,
  marksShown,
  onSelection,
  onPhrase,
}: ClickableTextProps) {
  const paragraphs = useMemo(() => splitText(body), [body]);
  const words = useMemo(() => indexWords(paragraphs), [paragraphs]);
  const container = useRef<HTMLDivElement>(null);
  /** Where the keyboard's range started (a word index), while there is one. */
  const rangeAnchor = useRef<number | null>(null);
  const savedNote = useId();

  // The browser's selection, extended to whole words. Words are found by a binary search on their
  // positions, so a drag over a long text stays smooth.
  useEffect(() => {
    function handleSelectionChange() {
      const root = container.current;
      const selection = window.getSelection();
      if (!root || !selection || selection.isCollapsed || selection.rangeCount === 0) {
        // The keyboard's range isn't a browser selection: keep it.
        if (rangeAnchor.current === null) onSelection(null);
        return;
      }
      const range = selection.getRangeAt(0);
      if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) {
        onSelection(null);
        return;
      }
      if (rangeAnchor.current !== null) {
        markRange(root, 0, 0);
        rangeAnchor.current = null;
      }
      const spans = root.querySelectorAll<HTMLElement>("[data-index]");
      // The first word that ends after the selection starts, and the last that starts before it ends.
      let first = firstWhere(spans.length, (i) => range.comparePoint(spans[i], spans[i].childNodes.length) !== -1);
      let last = firstWhere(spans.length, (i) => range.comparePoint(spans[i], 0) === 1) - 1;
      // A selection starting right after a word's last letter, or ending before its first, leaves it out.
      if (first < spans.length && range.startContainer === spans[first].firstChild && range.startOffset === spans[first].textContent?.length) first++;
      if (last >= 0 && range.endContainer === spans[last].firstChild && range.endOffset === 0) last--;
      onSelection(first <= last ? phraseBetween(body, words, first, last) : null);
    }
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, [body, words, onSelection]);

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

  function wordNumber(index: number): HTMLElement | null {
    return container.current?.querySelector<HTMLElement>(`[data-index="${index}"]`) ?? null;
  }

  function clearRange() {
    if (rangeAnchor.current === null) return;
    if (container.current) markRange(container.current, 0, 0);
    rangeAnchor.current = null;
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const word = wordAt(event.target);
    // Selecting text to copy it isn't a click on a word.
    if (!word || !window.getSelection()?.isCollapsed) return;
    if (rangeAnchor.current !== null) {
      clearRange();
      onSelection(null);
    }
    open(word);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const word = wordAt(event.target);
    if (!word) return;
    const index = Number(word.dataset.index);
    const anchor = rangeAnchor.current;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const range = anchor === null ? null : phraseBetween(body, words, anchor, index);
      if (range === null) {
        open(word);
      } else if ("phrase" in range) {
        clearRange();
        onPhrase(range.phrase);
      }
      // A range that can't be a phrase does nothing: the bar says why.
      return;
    }
    if (event.key === "Escape" && anchor !== null) {
      event.preventDefault();
      clearRange();
      onSelection(null);
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    const next = wordNumber(index + step);
    if (!next) return;
    event.preventDefault();
    if (event.shiftKey) {
      const start = anchor ?? index;
      rangeAnchor.current = start;
      if (container.current) markRange(container.current, start, index + step);
      onSelection(phraseBetween(body, words, start, index + step));
    } else if (anchor !== null) {
      clearRange();
      onSelection(null);
    }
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

/** Marks the words from `a` to `b` of the text in `root` as the keyboard's range; none if they're one word. */
function markRange(root: HTMLElement, a: number, b: number) {
  root.querySelectorAll("[data-range]").forEach((word) => word.removeAttribute("data-range"));
  if (a === b) return;
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
    root.querySelector(`[data-index="${i}"]`)?.setAttribute("data-range", "");
  }
}

interface ParagraphViewProps {
  paragraph: Paragraph;
  saved: SavedNames;
  /** The id of the "In your vocabulary" note. */
  savedNote: string;
}

const ParagraphView = memo(function ParagraphView({ paragraph, saved, savedNote }: ParagraphViewProps) {
  const marked = savedPositions(paragraph.tokens, saved);
  return (
    <span>
      {paragraph.tokens.map((token, i) => {
        if (token.kind !== "word") return token.text;
        const isSaved = marked.has(i);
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
