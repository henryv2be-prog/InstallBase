"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KfHelpLabel } from "@/components/kasifind/kf-help-tooltip";
import { KfLocationPicker } from "@/components/kasifind/kf-location-picker";
import { LISTING_WIZARD_HELP } from "@/lib/kasifind/listing-wizard-help-copy";

type Props = {
  defaultLocationLabel: string;
  initialLatitude: number | null;
  initialLongitude: number | null;
  initialHideExactLocation: boolean;
  showMap: boolean;
  mapInteractive: boolean;
};

export function KfWizardLocationStep({
  defaultLocationLabel,
  initialLatitude,
  initialLongitude,
  initialHideExactLocation,
  showMap,
  mapInteractive,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const userEditedRef = useRef(defaultLocationLabel.trim().length > 0);
  const lastAutoRef = useRef<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  const applyLabel = useCallback((label: string, auto: boolean) => {
    const input = inputRef.current;
    if (!input) return;
    input.value = label;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (auto) lastAutoRef.current = label;
    setSuggestion(null);
  }, []);

  const suggestFromPin = useCallback((lat: number, lng: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setResolving(true);
      try {
        const res = await fetch(
          `/api/geocode/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`
        );
        const data = (await res.json()) as { label?: string | null };
        const label = data.label?.trim() ?? null;
        if (!label) return;

        const input = inputRef.current;
        const current = input?.value.trim() ?? "";
        const canAutoApply =
          !userEditedRef.current ||
          !current ||
          current === lastAutoRef.current;

        if (canAutoApply) {
          applyLabel(label, true);
        } else if (current !== label) {
          setSuggestion(label);
        }
      } catch {
        /* non-blocking polish */
      } finally {
        setResolving(false);
      }
    }, 450);
  }, [applyLabel]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div className="kf-wizard-fields kf-listing-flow-stack kf-listing-flow-stack--map">
      <div className="kf-wizard-area-field">
        <label className="kf-label kf-wizard-area-label" htmlFor="kf-wizard-location-label">
          <KfHelpLabel
            title={LISTING_WIZARD_HELP.locationLabel.title}
            content={LISTING_WIZARD_HELP.locationLabel.content}
          >
            Area customers see
          </KfHelpLabel>
        </label>
        <p className="kf-wizard-area-lead">
          Neighbourhood or suburb — e.g. <strong>Discovery, Roodepoort</strong>. We can suggest this from
          your map pin.
        </p>
        <input
          ref={inputRef}
          id="kf-wizard-location-label"
          name="locationLabel"
          required
          defaultValue={defaultLocationLabel}
          placeholder="e.g. Discovery, Roodepoort"
          className="kf-input kf-input-compact kf-wizard-area-input mt-1"
          onInput={() => {
            userEditedRef.current = true;
            setSuggestion(null);
          }}
        />
        {resolving ? (
          <p className="kf-wizard-area-suggest-status" role="status">
            Reading area from your pin…
          </p>
        ) : suggestion ? (
          <p className="kf-wizard-area-suggest" role="status">
            Suggested from your pin:{" "}
            <button
              type="button"
              className="kf-wizard-area-suggest-btn"
              onClick={() => {
                applyLabel(suggestion, true);
                userEditedRef.current = false;
              }}
            >
              {suggestion}
            </button>
          </p>
        ) : null}
      </div>
      <div className="kf-location-map--flow">
        <KfLocationPicker
          key={`${initialLatitude ?? "new"}-${initialLongitude ?? "new"}-${initialHideExactLocation ?? true}`}
          initialLatitude={initialLatitude}
          initialLongitude={initialLongitude}
          initialHideExactLocation={initialHideExactLocation}
          showMap={showMap}
          mapInteractive={mapInteractive}
          onPinChange={suggestFromPin}
        />
      </div>
    </div>
  );
}