"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fallbackSuggest } from "./suggest-core";
import type { Suggestions } from "./suggest-core";
import { DEBOUNCE_MS, LruCache, isAiResult, isSuggestions, lastChars } from "./suggestion-logic";

/**
 * Suggestions for `text`: waits for 300 ms without changes, asks /api/suggest,
 * cancels the previous request, remembers recent AI results, and falls back to the
 * built-in lists in the browser on any error. Built-in answers are shown but not
 * remembered, so coming back to the same text asks the AI again.
 */
export function useSuggestions(text: string): Suggestions {
  const cacheRef = useRef(new LruCache<Suggestions>());
  const [result, setResult] = useState<{ key: string; value: Suggestions } | null>(null);
  const key = lastChars(text);

  useEffect(() => {
    const cached = cacheRef.current.get(key);
    if (cached) {
      setResult({ key, value: cached });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let value: Suggestions;
      try {
        const res = await fetch("/api/suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: key }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("bad status");
        const body: unknown = await res.json();
        if (!isSuggestions(body)) throw new Error("bad body");
        value = { words: body.words, phrases: body.phrases };
        if (isAiResult(body)) cacheRef.current.set(key, value);
      } catch {
        if (controller.signal.aborted) return;
        value = fallbackSuggest(key);
      }
      setResult({ key, value });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key]);

  // Results only count for the text they were made for. Until they arrive, the
  // built-in lists (instant, no network) fill in, so Accept always has an answer.
  const instant = useMemo(() => fallbackSuggest(key), [key]);
  return result && result.key === key ? result.value : instant;
}
