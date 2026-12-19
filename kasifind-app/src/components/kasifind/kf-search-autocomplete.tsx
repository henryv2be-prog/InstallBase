"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { SearchSuggestion } from "@/lib/kasifind/search-suggestions";

type Props = {
  query: string;
  enabled: boolean;
  onSelect: (query: string) => void;
  inputId: string;
};

export function KfSearchAutocomplete({ query, enabled, onSelect, inputId }: Props) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const dismissPanel = useCallback(() => {
    abortRef.current?.abort();
    setDismissed(true);
    setSuggestions([]);
    setLoading(false);
    setActiveIndex(-1);
  }, []);

  const canSuggest =
    enabled && focused && !dismissed && query.trim().length >= 2;
  const open = canSuggest && (loading || suggestions.length > 0);

  const fetchSuggestions = useCallback(async (q: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        setSuggestions([]);
        return;
      }
      const data = (await res.json()) as { suggestions?: SearchSuggestion[] };
      setSuggestions(data.suggestions ?? []);
      setActiveIndex(-1);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const input = document.getElementById(inputId);
    if (!input) return;

    const onFocus = () => {
      setFocused(true);
      setDismissed(false);
    };
    const onBlur = () => {
      setFocused(false);
      dismissPanel();
    };
    const form = input.closest("form");
    const onSubmit = () => dismissPanel();

    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    form?.addEventListener("submit", onSubmit);

    return () => {
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
      form?.removeEventListener("submit", onSubmit);
    };
  }, [dismissPanel, inputId]);

  useEffect(() => {
    if (!canSuggest) {
      if (!focused || dismissed || query.trim().length < 2) {
        abortRef.current?.abort();
        setSuggestions([]);
        setLoading(false);
        setActiveIndex(-1);
      }
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchSuggestions(query.trim());
    }, 280);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, canSuggest, focused, dismissed, fetchSuggestions]);

  useEffect(() => {
    if (!open) return;
    const onScroll = () => dismissPanel();
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", onScroll, { capture: true });
  }, [open, dismissPanel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!open || suggestions.length === 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.id !== inputId) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % suggestions.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
      } else if (e.key === "Enter" && activeIndex >= 0) {
        e.preventDefault();
        dismissPanel();
        onSelect(suggestions[activeIndex]!.query);
      } else if (e.key === "Escape") {
        dismissPanel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, suggestions, activeIndex, onSelect, inputId, dismissPanel]);

  if (!open) return null;

  return (
    <div className="kf-search-suggest-panel" role="presentation">
      {loading && suggestions.length === 0 ? (
        <p className="kf-search-suggest-status" role="status">
          Suggestions…
        </p>
      ) : null}
      <ul id={listId} className="kf-search-suggest-list" role="listbox" aria-label="Search suggestions">
        {suggestions.map((s, index) => (
          <li key={`${s.kind}-${s.label}`} role="option" aria-selected={index === activeIndex}>
            <button
              type="button"
              className={`kf-search-suggest-item${index === activeIndex ? " is-active" : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                dismissPanel();
                onSelect(s.query);
              }}
            >
              <span className="kf-search-suggest-label">{s.label}</span>
              {s.kind === "problem" ? (
                <span className="kf-search-suggest-kind">Problem</span>
              ) : s.kind === "category" ? (
                <span className="kf-search-suggest-kind">Category</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}