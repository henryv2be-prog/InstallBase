"use client";

import { useCallback, useState } from "react";
import { Loader2, MapPin, Navigation, Shield } from "lucide-react";
import { KfLocationMap } from "@/components/kasifind/kf-location-map";
import { APPROXIMATE_MAP_RADIUS_M } from "@/lib/kasifind/location-display";
import {
  publishLocationErrorMessage,
  requestCurrentPositionForPublish,
} from "@/lib/kasifind/request-current-position";
import { SA_MAP_DEFAULT_VIEW } from "@/lib/kasifind/geo";
import { useKfToast } from "@/components/kasifind/kf-toast";

type Props = {
  initialLatitude: number | null;
  initialLongitude: number | null;
  initialHideExactLocation: boolean;
  /** When false, omit the Leaflet map (mobile admin page scroll). */
  showMap?: boolean;
  mapInteractive?: boolean;
};

export function KfLocationPicker({
  initialLatitude,
  initialLongitude,
  initialHideExactLocation,
  showMap = true,
  mapInteractive = true,
}: Props) {
  const toast = useKfToast();
  const hasSavedPin =
    initialLatitude !== null &&
    initialLongitude !== null &&
    Number.isFinite(initialLatitude) &&
    Number.isFinite(initialLongitude);

  const [pinPlaced, setPinPlaced] = useState(hasSavedPin);
  const [latitude, setLatitude] = useState(initialLatitude ?? SA_MAP_DEFAULT_VIEW.latitude);
  const [longitude, setLongitude] = useState(initialLongitude ?? SA_MAP_DEFAULT_VIEW.longitude);
  const [hideExactLocation, setHideExactLocation] = useState(initialHideExactLocation);
  const [locating, setLocating] = useState(false);
  const [privacyChosen, setPrivacyChosen] = useState(hasSavedPin);

  const approximate = hideExactLocation;

  const applyPosition = useCallback((lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setPinPlaced(true);
  }, []);

  const useMyLocation = useCallback(async () => {
    setLocating(true);
    const position = await requestCurrentPositionForPublish();
    setLocating(false);
    if (position.ok === true) {
      applyPosition(position.latitude, position.longitude);
      return;
    }
    toast.error(publishLocationErrorMessage(position.reason));
  }, [applyPosition, toast]);

  const chooseApproximate = () => {
    setHideExactLocation(true);
    setPrivacyChosen(true);
  };

  const chooseExact = () => {
    setHideExactLocation(false);
    setPrivacyChosen(true);
    if (!pinPlaced && !locating) {
      void useMyLocation();
    }
  };

  const reopenPrivacyChoice = () => {
    setPrivacyChosen(false);
  };

  return (
    <div className="kf-location-picker space-y-3">
      <input type="hidden" name="latitude" value={pinPlaced ? String(latitude) : ""} readOnly />
      <input type="hidden" name="longitude" value={pinPlaced ? String(longitude) : ""} readOnly />
      <input type="hidden" name="locationConfirmed" value={pinPlaced ? "true" : "false"} readOnly />
      <input type="hidden" name="hideExactLocation" value={hideExactLocation ? "true" : "false"} />

      {!privacyChosen ? (
        <fieldset className="kf-location-privacy m-0 min-w-0 border-none p-0">
          <legend className="kf-label mb-2 block w-full">
            Share your exact location, or only an approximate area?
          </legend>
          <div className="kf-location-privacy-options">
            <button
              type="button"
              className="kf-location-privacy-option"
              onClick={chooseApproximate}
            >
              <Shield className="h-5 w-5 shrink-0 text-[var(--kf-forest)]" aria-hidden />
              <span className="min-w-0 text-left">
                <span className="block text-sm font-semibold text-[var(--kf-charcoal)]">
                  Approximate area
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-[var(--kf-muted)]">
                  Customers see a ~1&nbsp;km circle — your street stays private.
                </span>
              </span>
            </button>
            <button
              type="button"
              className="kf-location-privacy-option"
              onClick={chooseExact}
            >
              <MapPin className="h-5 w-5 shrink-0 text-[var(--kf-forest)]" aria-hidden />
              <span className="min-w-0 text-left">
                <span className="block text-sm font-semibold text-[var(--kf-charcoal)]">
                  Exact location
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-[var(--kf-muted)]">
                  Pin your shop or workplace — we can use GPS to place it.
                </span>
              </span>
            </button>
          </div>
        </fieldset>
      ) : (
        <>
          <div className="kf-location-privacy-summary">
            <p className="m-0 text-sm text-[var(--kf-charcoal)]">
              Showing{" "}
              <strong>{hideExactLocation ? "approximate area" : "exact pin"}</strong> on your
              listing map.
            </p>
            <button type="button" className="kf-link text-xs font-semibold" onClick={reopenPrivacyChoice}>
              Change
            </button>
          </div>

          {showMap ? (
            <KfLocationMap
              latitude={latitude}
              longitude={longitude}
              pinPlaced={pinPlaced}
              approximate={approximate}
              radiusMeters={approximate && pinPlaced ? APPROXIMATE_MAP_RADIUS_M : null}
              interactive={mapInteractive}
              onLocationChange={applyPosition}
            />
          ) : (
            <p className="kf-help m-0 rounded-lg border border-dashed border-[var(--kf-border)] bg-[var(--kf-ivory)] px-3 py-2 text-center text-xs">
              Map hidden on small screens so you can scroll. Use <strong>My location</strong> or edit
              on desktop to move the pin.
            </p>
          )}

          <button
            type="button"
            className="kf-btn kf-btn-outline w-full min-h-[2.75rem] text-sm"
            disabled={locating}
            onClick={() => void useMyLocation()}
          >
            {locating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Getting GPS…
              </>
            ) : (
              <>
                <Navigation className="h-4 w-4" aria-hidden />
                Use my location
              </>
            )}
          </button>

          {!pinPlaced ? (
            <p className="kf-help m-0 text-center" role="status">
              {hideExactLocation
                ? "Tap the map or use My location to confirm your area."
                : "Allow GPS or tap the map to place your pin."}
            </p>
          ) : (
            <p className="kf-help m-0 text-center text-[var(--kf-forest)]" role="status">
              Location set — drag the pin if you need to adjust it.
            </p>
          )}
        </>
      )}
    </div>
  );
}