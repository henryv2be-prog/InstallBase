"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { KfCategory } from "@/components/kasifind/types";
import { parseListingServiceLines } from "@/lib/kasifind/listing-upsert-shared";
import { mergeWizardServiceSuggestions } from "@/lib/kasifind/wizard-service-suggestions";

function servicesTextarea(form: HTMLFormElement): HTMLTextAreaElement | null {
  return form.querySelector('textarea[name="services"]');
}

function selectedCategorySlugs(form: HTMLFormElement, categories: KfCategory[]): string[] {
  const selected = new Set(
    form.querySelectorAll('input[name="categoryId"]:checked').values().map((el) => (el as HTMLInputElement).value)
  );
  const slugs: string[] = [];
  for (const cat of categories) {
    if (selected.has(cat.id)) slugs.push(cat.slug);
    for (const child of cat.children) {
      if (selected.has(child.id)) slugs.push(child.slug);
    }
  }
  return slugs;
}

function serviceLineSet(text: string): Set<string> {
  return new Set(parseListingServiceLines(text).map((s) => s.toLowerCase()));
}

function appendServiceLine(textarea: HTMLTextAreaElement, line: string) {
  const existing = parseListingServiceLines(textarea.value);
  const key = line.trim().toLowerCase();
  if (!key || existing.some((s) => s.toLowerCase() === key)) return;
  const next = [...existing, line.trim()].join("\n");
  textarea.value = next;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

export function KfWizardServiceSuggestions({
  formId,
  categories,
}: {
  formId: string;
  categories: KfCategory[];
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [addedKeys, setAddedKeys] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => {
    const form = document.getElementById(formId);
    if (!(form instanceof HTMLFormElement)) return;
    const slugs = selectedCategorySlugs(form, categories);
    setSuggestions(mergeWizardServiceSuggestions(slugs));
    const textarea = servicesTextarea(form);
    setAddedKeys(textarea ? serviceLineSet(textarea.value) : new Set());
  }, [categories, formId]);

  useEffect(() => {
    refresh();
    const form = document.getElementById(formId);
    if (!(form instanceof HTMLFormElement)) return;
    const onChange = () => refresh();
    form.addEventListener("change", onChange);
    form.addEventListener("input", onChange);
    return () => {
      form.removeEventListener("change", onChange);
      form.removeEventListener("input", onChange);
    };
  }, [formId, refresh]);

  const visible = useMemo(() => suggestions.filter((s) => !addedKeys.has(s.toLowerCase())), [addedKeys, suggestions]);

  if (visible.length === 0) return null;

  return (
    <div className="kf-wizard-service-suggestions" aria-live="polite">
      <p className="kf-wizard-service-suggestions-label">Suggested for your categories</p>
      <div className="kf-wizard-service-suggestions-chips">
        {visible.map((label) => (
          <button
            key={label}
            type="button"
            className="kf-wizard-suggest-chip"
            onClick={() => {
              const form = document.getElementById(formId);
              if (!(form instanceof HTMLFormElement)) return;
              const textarea = servicesTextarea(form);
              if (!textarea) return;
              appendServiceLine(textarea, label);
              refresh();
            }}
          >
            + {label}
          </button>
        ))}
      </div>
    </div>
  );
}