"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { KfLocationMap } from "@/components/kasifind/kf-location-map";
import { APPROXIMATE_MAP_RADIUS_M } from "@/lib/kasifind/location-display";
import {
  publishLocationErrorMessage,
  requestCurrentPositionForPublish,
} from "@/lib/kasifind/request-current-position";
import { SA_MAP_DEFAULT_VIEW } from "@/lib/kasifind/geo";
import { KfHelpTooltip } from "@/components/kasifind/kf-help-tooltip";
import { useKfToast } from "@/components/kasifind/kf-toast";
import { LISTING_WIZARD_HELP } from "@/lib/kasifind/listing-wizard-help-copy";

type Props = {
  initialLatitude: number | null;
  initialLongitude: number | null;
  initialHideExactLocation: boolean;
  /** When false, omit the Leaflet map (mobile admin page scroll). */
  showMap?: boolean;
  mapInteractive?: boolean;
  /** Fires when the pin is placed or moved (wizard area label suggestions). */
  onPinChange?: (latitude: number, longitude: number) => void;
};

export function KfLocationPicker({
  initialLatitude,
  initialLongitude,
  initialHideExactLocation,
  showMap = true,
  mapInteractive = true,
  onPinChange,
}: Props) {
  const toast = useKfToast();
  const gpsAutoStartedRef = useRef(false);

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

  const approximate = hideExactLocation;

  const applyPosition = useCallback(
    (lat: number, lng: number) => {
      setLatitude(lat);
      setLongitude(lng);
      setPinPlaced(true);
      onPinChange?.(lat, lng);
    },
    [onPinChange]
  );

  useEffect(() => {
    if (!pinPlaced || !onPinChange) return;
    onPinChange(latitude, longitude);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial saved pin only
  }, []);

  const useMyLocation = useCallback(async () => {
    setLocating(true);
    const position = await requestCurrentPositionForPublish();
    setLocating(false);
    if (position.ok === true) {
      applyPosition(position.latitude, position.longitude);
      return true;
    }
    toast.error(publishLocationErrorMessage(position.reason));
    return false;
  }, [applyPosition, toast]);

  useEffect(() => {
    if (pinPlaced || gpsAutoStartedRef.current) return;
    gpsAutoStartedRef.current = true;
    void useMyLocation();
  }, [pinPlaced, useMyLocation]);

  const setVisibility = (nextApproximate: boolean) => {
    setHideExactLocation(nextApproximate);
    if (!nextApproximate && !pinPlaced && !locating) {
      void useMyLocation();
    }
  };

  return (
    <div className="kf-location-picker">
      <input type="hidden" name="latitude" value={pinPlaced ? String(latitude) : ""} readOnly />
      <input type="hidden" name="longitude" value={pinPlaced ? String(longitude) : ""} readOnly />
      <input type="hidden" name="locationConfirmed" value={pinPlaced ? "true" : "false"} readOnly />
      <input type="hidden" name="hideExactLocation" value={hideExactLocation ? "true" : "false"} />

      <div className="kf-location-map-help">
        <span>Map pin</span>
        <KfHelpTooltip title={LISTING_WIZARD_HELP.mapPin.title} content={LISTING_WIZARD_HELP.mapPin.content} />
      </div>

      <div className="kf-location-visibility-wrap">
        <div className="kf-location-visibility" role="radiogroup" aria-label="Map visibility">
          <label
            className={`kf-location-visibility-btn${hideExactLocation ? " kf-location-visibility-btn--active" : ""}`}
          >
            <input
              type="radio"
              name="locationVisibilityChoice"
              className="sr-only"
              checked={hideExactLocation}
              onChange={() => setVisibility(true)}
            />
            Approximate
          </label>
          <label
            className={`kf-location-visibility-btn${!hideExactLocation ? " kf-location-visibility-btn--active" : ""}`}
          >
            <input
              type="radio"
              name="locationVisibilityChoice"
              className="sr-only"
              checked={!hideExactLocation}
              onChange={() => setVisibility(false)}
            />
            Exact
          </label>
        </div>
        <KfHelpTooltip
          title={LISTING_WIZARD_HELP.mapPrivacy.title}
          content={LISTING_WIZARD_HELP.mapPrivacy.content}
          policyHref={LISTING_WIZARD_HELP.mapPrivacy.policyHref}
        />
      </div>

      {showMap ? (
        <div className="kf-location-map-preview">
          {locating ? (
            <p className="kf-location-map-preview-status" role="status">
              <Loader2 className="inline h-3.5 w-3.5 animate-spin" aria-hidden /> Locating…
            </p>
          ) : null}
          <KfLocationMap
            latitude={latitude}
            longitude={longitude}
            pinPlaced={pinPlaced}
            approximate={approximate}
            radiusMeters={approximate && pinPlaced ? APPROXIMATE_MAP_RADIUS_M : null}
            interactive={mapInteractive}
            onLocationChange={applyPosition}
            className="kf-location-map--wizard-fill"
            keepMounted
          />
        </div>
      ) : (
        <p className="kf-help m-0 rounded-lg border border-dashed border-[var(--kf-border)] bg-[var(--kf-ivory)] px-3 py-2 text-center text-xs">
          Map hidden on small screens in admin — open on desktop to adjust the pin.
        </p>
      )}

      {!pinPlaced && !locating ? (
        <p className="kf-help m-0 text-center" role="status">
          Tap the map if GPS did not place your pin.
        </p>
      ) : pinPlaced ? (
        <p className="kf-help m-0 text-center text-[var(--kf-muted)]" role="status">
          This is what customers will see — drag the pin to adjust.
        </p>
      ) : null}
    </div>
  );
}