"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronDown,
  Loader2,
  PlusCircle,
  Search,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react";
import type { KfCategory, KfSearchResult } from "@/components/kasifind/types";
import { categoryIconForSlug } from "@/components/kasifind/category-icons";
import { KfProviderCard } from "@/components/kasifind/kf-provider-card";
import { useListingContactCtaLabels } from "@/components/kasifind/use-listing-contact-cta-labels";
import { KfEmptyState } from "@/components/kasifind/kf-empty-state";
import { trackKfEvent } from "@/lib/kasifind/track-client";
import { readLocationConsent, writeLocationConsent } from "@/lib/kasifind/location-consent-storage";
import {
  readDiscoveryState,
  writeDiscoveryState,
  type KfDiscoveryLocation,
  type KfRadiusMode,
} from "@/lib/kasifind/discovery-state";
import { useDiscoveryScrollRestore } from "@/components/kasifind/use-discovery-scroll-restore";
import { scheduleScrollDiscoveryToTop } from "@/lib/kasifind/discovery-scroll";
import { useHomeSearchBarPin } from "@/components/kasifind/use-home-search-bar-pin";
import { KfSearchAutocomplete } from "@/components/kasifind/kf-search-autocomplete";
import {
  DISCOVERY_RADIUS_CHIPS_KM,
  formatDiscoveryResultsSubtitle,
  radiusChipLabel,
} from "@/lib/kasifind/discovery-display";
import { BROWSE_LISTING_LIMIT } from "@/lib/kasifind/discovery-config";
import {
  homeBrowseRemainingCount,
  initialHomeBrowseVisibleCount,
  nextHomeBrowseVisibleCount,
  visibleCountForListingIndex,
} from "@/lib/kasifind/home-browse-visible";
import { readDiscoveryScroll } from "@/lib/kasifind/discovery-scroll";
import {
  KfDiscoveryScopeSwitch,
  type DiscoverySearchScope,
} from "@/components/kasifind/kf-discovery-scope-switch";
import { KfLocationConsentDialog } from "@/components/kasifind/kf-location-consent-dialog";
import { KfLocationSheet } from "@/components/kasifind/kf-location-sheet";
import type { GeocodeHit } from "@/lib/kasifind/geocode-utils";
import {
  HOME_LANDING_FADE_MS,
  HOME_LANDING_VEIL_PAINT_HOLD_MS,
  markHomeLandingVeilPlayed,
  shouldPlayHomeLandingVeil,
} from "@/lib/kasifind/category-flash-intro";

const KF_HOME_SEARCH_INPUT_ID = "kf-home-search-input";

const DEFAULT_CENTER = { lat: -26.2041, lng: 28.0473 };
const BROWSE_LOCATION_LABEL = "Browsing all areas";
const GPS_LOCATION_LABEL = "Near me";

type LocationState =
  | { mode: "browse"; label: string }
  | { mode: "gps"; lat: number; lng: number; label: string }
  | { mode: "manual"; lat: number; lng: number; label: string };

function discoveryScopeFromLocation(
  location: LocationState,
  locating: boolean,
  areaPickerOpen: boolean
): DiscoverySearchScope {
  if (areaPickerOpen || location.mode === "manual") return "area";
  if (locating || location.mode === "gps") return "near";
  return "nationwide";
}

function isLegacyDefaultManualCenter(loc: KfDiscoveryLocation): boolean {
  return (
    loc.mode === "manual" &&
    loc.lat === DEFAULT_CENTER.lat &&
    loc.lng === DEFAULT_CENTER.lng
  );
}

function ResultSkeletons() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2" aria-hidden>
      {[1, 2].map((i) => (
        <li key={i} className="kf-card overflow-hidden p-0">
          <div className="kf-skeleton aspect-[4/3] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <div className="kf-skeleton h-4 w-2/3" />
            <div className="kf-skeleton h-3 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}

type LandingVeilPhase = "pending" | "fading" | "off";

function initialLandingVeilPhase(): LandingVeilPhase {
  if (typeof window === "undefined") return "pending";
  return shouldPlayHomeLandingVeil() ? "pending" : "off";
}

function initialHomeRevealed(): boolean {
  if (typeof window === "undefined") return false;
  return !shouldPlayHomeLandingVeil();
}

export function KfHomeClient({
  dbConfigured,
  initialBrowseResults = [],
  providerPromo = null,
}: {
  dbConfigured: boolean;
  /** Server-rendered nationwide browse (SEO + first paint). */
  initialBrowseResults?: KfSearchResult[];
  /** Recruitment CTA for visitors and providers without a listing yet. */
  providerPromo?: { href: string; label: string } | null;
}) {
  const hasInitialBrowse = initialBrowseResults.length > 0;
  const [location, setLocation] = useState<LocationState>({
    mode: "browse",
    label: BROWSE_LOCATION_LABEL,
  });
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [radiusMode, setRadiusMode] = useState<KfRadiusMode>("auto");
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [categories, setCategories] = useState<KfCategory[]>([]);
  const [results, setResults] = useState<KfSearchResult[]>(initialBrowseResults);
  const [visibleResultCount, setVisibleResultCount] = useState(() =>
    initialHomeBrowseVisibleCount(initialBrowseResults.length)
  );
  const [searchMeta, setSearchMeta] = useState<{
    expanded: boolean;
    radiusKm: number;
    browse?: boolean;
    unboundedDistance?: boolean;
    includesSurroundingAreas?: boolean;
    coverageExhausted?: boolean;
  } | null>(
    hasInitialBrowse ? { browse: true, expanded: false, radiusKm: 0 } : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [filtersHydrated, setFiltersHydrated] = useState(false);
  const searchGenerationRef = useRef(0);
  const scrollToTopCancelRef = useRef<(() => void) | null>(null);
  const searchPinAnchorRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const suppressSearchBarHideRef = useRef(false);
  const suppressSearchBarHideTimerRef = useRef<number | null>(null);
  const holdSearchBarVisible = useCallback(() => {
    suppressSearchBarHideRef.current = true;
    if (suppressSearchBarHideTimerRef.current !== null) {
      window.clearTimeout(suppressSearchBarHideTimerRef.current);
    }
    suppressSearchBarHideTimerRef.current = window.setTimeout(() => {
      suppressSearchBarHideRef.current = false;
      suppressSearchBarHideTimerRef.current = null;
    }, 1200);
  }, []);

  useEffect(
    () => () => {
      if (suppressSearchBarHideTimerRef.current !== null) {
        window.clearTimeout(suppressSearchBarHideTimerRef.current);
      }
    },
    []
  );

  const searchBarPin = useHomeSearchBarPin(searchPinAnchorRef, searchBarRef, {
    suppressHideRef: suppressSearchBarHideRef,
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (searchBarPin.pinned) {
      root.dataset.kfHomeSearchPinned = "true";
    } else {
      delete root.dataset.kfHomeSearchPinned;
    }
    return () => {
      delete root.dataset.kfHomeSearchPinned;
    };
  }, [searchBarPin.pinned]);
  const [searchHasRun, setSearchHasRun] = useState(hasInitialBrowse);
  const skipSeededBrowseFetchRef = useRef(hasInitialBrowse);
  const [landingVeil, setLandingVeil] = useState<LandingVeilPhase>(initialLandingVeilPhase);
  const [homeRevealed, setHomeRevealed] = useState(initialHomeRevealed);

  useLayoutEffect(() => {
    if (!shouldPlayHomeLandingVeil()) {
      setLandingVeil("off");
      setHomeRevealed(true);
      return;
    }
    if (landingVeil === "off") setLandingVeil("pending");
  }, []);

  useLayoutEffect(() => {
    if (landingVeil !== "pending") return;
    const paintHold = window.setTimeout(() => {
      markHomeLandingVeilPlayed();
      setHomeRevealed(true);
      setLandingVeil("fading");
    }, HOME_LANDING_VEIL_PAINT_HOLD_MS);
    return () => window.clearTimeout(paintHold);
  }, [landingVeil]);

  useEffect(() => {
    if (landingVeil !== "fading") return;
    const timer = window.setTimeout(() => setLandingVeil("off"), HOME_LANDING_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [landingVeil]);

  useEffect(() => {
    const saved = readDiscoveryState();
    if (saved) {
      setQuery(saved.query);
      setRadiusKm(saved.radiusKm);
      setRadiusMode(saved.radiusMode ?? "auto");
      setCategorySlug(saved.categorySlug);
      if (saved.location) {
        let restored: LocationState = saved.location;
        if (isLegacyDefaultManualCenter(saved.location)) {
          restored = { mode: "browse", label: BROWSE_LOCATION_LABEL };
        }
        setLocation(restored);
      } else {
        const consent = readLocationConsent();
        if (consent === "dismissed" || consent === "denied") {
          setLocation({ mode: "browse", label: BROWSE_LOCATION_LABEL });
        }
      }
    }
    setFiltersHydrated(true);
  }, []);

  const { cancelPendingRestore } = useDiscoveryScrollRestore({
    ready: filtersHydrated,
    loading,
    hasSearchRun: searchHasRun,
  });

  useLayoutEffect(() => {
    if (!filtersHydrated || results.length === 0) return;
    const bookmark = readDiscoveryScroll();
    if (!bookmark) return;
    const index = results.findIndex((r) => r.id === bookmark.listingId);
    if (index < 0) return;
    const need = visibleCountForListingIndex(index, results.length);
    setVisibleResultCount((prev) => Math.max(prev, need));
  }, [filtersHydrated, results]);

  useEffect(() => {
    if (!filtersHydrated) return;
    writeDiscoveryState({ query, radiusKm, radiusMode, categorySlug, location });
  }, [query, radiusKm, radiusMode, categorySlug, location, filtersHydrated]);

  useEffect(() => {
    if (!dbConfigured) return;
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        if (data.categories) setCategories(data.categories);
      })
      .catch(() => undefined);
  }, [dbConfigured]);

  const usesBrowseMode = location.mode === "browse";

  const impressionScopeKey = useMemo(() => {
    if (results.length === 0) return null;
    const effectiveRadius = searchMeta?.browse ? "browse" : String(searchMeta?.radiusKm ?? radiusKm);
    const geoKey =
      location.mode === "browse"
        ? "browse"
        : `${location.lat.toFixed(3)},${location.lng.toFixed(3)}`;
    return [
      query.trim(),
      categorySlug ?? "",
      effectiveRadius,
      geoKey,
      results.map((r) => r.id).join(","),
    ].join("|");
  }, [query, categorySlug, searchMeta, radiusKm, location, results]);

  const visibleResults = useMemo(
    () => results.slice(0, visibleResultCount),
    [results, visibleResultCount]
  );
  const browseRemaining = homeBrowseRemainingCount(visibleResultCount, results.length);
  const visibleListingIds = useMemo(() => visibleResults.map((r) => r.id), [visibleResults]);
  const contactCtaLabels = useListingContactCtaLabels(visibleListingIds, impressionScopeKey);

  const switchToBrowseMode = useCallback(() => {
    setLocation({ mode: "browse", label: BROWSE_LOCATION_LABEL });
  }, []);

  const openAreaPicker = useCallback(() => {
    setLocationSheetOpen(true);
  }, []);

  const requestNearMe = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Your browser does not support location. Pick an area under Set location.");
      openAreaPicker();
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        writeLocationConsent("granted");
        setLocation({
          mode: "gps",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: GPS_LOCATION_LABEL,
        });
        setLocationSheetOpen(false);
        setLocationDialogOpen(false);
        setLocating(false);
      },
      (err) => {
        if (err.code === 1) {
          writeLocationConsent("denied");
          setError("Location blocked — choose Set location or Nationwide.");
        }
        setLocationDialogOpen(false);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300_000 }
    );
  }, [openAreaPicker]);

  const dismissLocationPrompt = useCallback(() => {
    writeLocationConsent("dismissed");
    switchToBrowseMode();
    setLocationDialogOpen(false);
  }, [switchToBrowseMode]);

  const confirmNearMeFromDialog = useCallback(() => {
    writeLocationConsent("granted");
    requestNearMe();
  }, [requestNearMe]);

  const startNearMeWithConsent = useCallback(() => {
    if (locating) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Your browser does not support location. Pick an area under Set location.");
      openAreaPicker();
      return;
    }
    const consent = readLocationConsent();
    if (consent === "granted") {
      requestNearMe();
      return;
    }
    if (consent === "denied") {
      setError("Location blocked — choose Set location or Nationwide.");
      return;
    }

    const openDialog = () => setLocationDialogOpen(true);

    if (navigator.permissions?.query) {
      void navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "granted") {
            writeLocationConsent("granted");
            requestNearMe();
            return;
          }
          if (status.state === "denied") {
            writeLocationConsent("denied");
            setError("Location blocked — choose Set location or Nationwide.");
            return;
          }
          openDialog();
        })
        .catch(() => openDialog());
      return;
    }

    openDialog();
  }, [locating, openAreaPicker, requestNearMe]);

  const handleScopeSelect = useCallback(
    (scope: DiscoverySearchScope) => {
      if (scope === "nationwide") {
        switchToBrowseMode();
        setLocationSheetOpen(false);
        setLocationDialogOpen(false);
        return;
      }
      if (scope === "near") {
        startNearMeWithConsent();
        return;
      }
      openAreaPicker();
    },
    [openAreaPicker, startNearMeWithConsent, switchToBrowseMode]
  );

  type RunSearchOpts = {
    preferAutoExpand?: boolean;
    query?: string;
    categorySlug?: string | null;
    radiusKm?: number;
    radiusMode?: KfRadiusMode;
    /** Scroll to top when results land (default true). Set false for background refresh / scroll restore. */
    scrollToTop?: boolean;
  };

  const runSearch = useCallback(
    async (opts?: RunSearchOpts) => {
      if (!dbConfigured) {
        setError("KasiFind database is not configured on this server.");
        return;
      }
      const q = (opts?.query !== undefined ? opts.query : query).trim();
      const cat = opts?.categorySlug !== undefined ? opts.categorySlug : categorySlug;
      const km = opts?.radiusKm ?? radiusKm;
      const mode = opts?.radiusMode ?? radiusMode;

      const generation = ++searchGenerationRef.current;
      const userDrivenScrollToTop = opts?.scrollToTop !== false;
      if (userDrivenScrollToTop) {
        holdSearchBarVisible();
        cancelPendingRestore();
        scrollToTopCancelRef.current?.();
        scrollToTopCancelRef.current = null;
      }
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ q });
        if (cat) params.set("category", cat);

        if (location.mode === "browse") {
          params.set("browse", "1");
          params.set("limit", String(BROWSE_LISTING_LIMIT));
        } else {
          const useAutoExpand =
            opts?.preferAutoExpand === true ||
            (opts?.preferAutoExpand !== false && mode === "auto");
          params.set("lat", String(location.lat));
          params.set("lng", String(location.lng));
          params.set("radiusKm", String(km));
          params.set("autoExpand", useAutoExpand ? "1" : "0");
        }

        const res = await fetch(`/api/search?${params}`);
        const data = await res.json();
        if (generation !== searchGenerationRef.current) return;
        if (!res.ok) {
          setError(data.error ?? "Search failed.");
          setResults([]);
          setVisibleResultCount(0);
          return;
        }
        const nextResults = data.results ?? [];
        setResults(nextResults);
        setVisibleResultCount(initialHomeBrowseVisibleCount(nextResults.length));
        if (data.browse) {
          setSearchMeta({ browse: true, expanded: false, radiusKm: 0 });
        } else {
          setSearchMeta({
            expanded: Boolean(data.expanded),
            radiusKm: data.radiusKm ?? km,
            unboundedDistance: Boolean(data.unboundedDistance),
            includesSurroundingAreas: Boolean(data.includesSurroundingAreas),
            coverageExhausted: Boolean(data.coverageExhausted),
          });
        }
        trackKfEvent("SEARCH", {
          query: q || undefined,
          regionLabel: location.mode === "browse" ? "Nationwide (no location)" : location.label,
        });
      } catch {
        setError("Network error. Check your connection and try again.");
      } finally {
        if (generation === searchGenerationRef.current) {
          setSearchHasRun(true);
          if (userDrivenScrollToTop) {
            holdSearchBarVisible();
            scrollToTopCancelRef.current?.();
            scrollToTopCancelRef.current = scheduleScrollDiscoveryToTop();
          }
        }
        setLoading(false);
      }
    },
    [cancelPendingRestore, categorySlug, dbConfigured, holdSearchBarVisible, location, query, radiusKm, radiusMode]
  );

  const clearAllFilters = useCallback(() => {
    setQuery("");
    setCategorySlug(null);
    void runSearch({ preferAutoExpand: true, query: "", categorySlug: null });
  }, [runSearch]);

  useEffect(() => {
    if (!categorySlug || !dbConfigured) return;
    const cat = categories.find((c) => c.slug === categorySlug);
    if (cat) trackKfEvent("CATEGORY_BROWSE", { categoryId: cat.id });
  }, [categorySlug, categories, dbConfigured]);

  useEffect(() => {
    if (!dbConfigured || !filtersHydrated) return;
    if (
      skipSeededBrowseFetchRef.current &&
      location.mode === "browse" &&
      !query.trim() &&
      !categorySlug
    ) {
      skipSeededBrowseFetchRef.current = false;
      setSearchHasRun(true);
      return;
    }
    void runSearch({ scrollToTop: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when location source changes
  }, [dbConfigured, filtersHydrated, location]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return;

    let cancelled = false;
    let statusRef: PermissionStatus | null = null;
    let onPermissionChange: (() => void) | null = null;

    void navigator.permissions.query({ name: "geolocation" }).then((status) => {
      if (cancelled) return;
      statusRef = status;
      const syncPermission = () => {
        if (status.state === "granted") {
          writeLocationConsent("granted");
          return;
        }
        if (status.state === "denied") {
          writeLocationConsent("denied");
          setLocation((prev) =>
            prev.mode === "gps" ? { mode: "browse", label: BROWSE_LOCATION_LABEL } : prev
          );
          return;
        }
      };
      onPermissionChange = () => {
        syncPermission();
      };
      syncPermission();
      status.addEventListener("change", onPermissionChange);
    });

    return () => {
      cancelled = true;
      if (statusRef && onPermissionChange)
        statusRef.removeEventListener("change", onPermissionChange);
    };
  }, []);

  const radiusSummaryLabel = radiusMode === "auto" ? radiusChipLabel("auto") : radiusChipLabel(radiusKm);

  const discoveryScope = discoveryScopeFromLocation(location, locating, locationSheetOpen);
  const manualAreaHint =
    location.mode === "manual"
      ? location.label.split(",")[0]?.trim() || location.label
      : null;

  const resultsSubtitle = useMemo(
    () =>
      formatDiscoveryResultsSubtitle({
        location,
        radiusMode,
        selectedRadiusKm: radiusKm,
        searchMeta,
      }),
    [location, radiusMode, radiusKm, searchMeta]
  );

  const activeCategoryName = categorySlug
    ? categories.find((c) => c.slug === categorySlug)?.name ?? categorySlug
    : null;
  const hasActiveFilters = Boolean(query.trim() || categorySlug);

  if (!dbConfigured) {
    return (
      <div className="kf-card p-6 kf-animate-in">
        <h1 className="kf-section-title">KasiFind</h1>
        <p className="mt-2 text-sm text-[var(--kf-muted)]">
          Set <code className="text-xs">KASIFIND_DATABASE_URL</code> on the server, run migrations,
          and redeploy to enable search.
        </p>
      </div>
    );
  }

  return (
    <div className={`kf-home-landing pb-2${homeRevealed ? " kf-home-landing--revealed" : ""}`}>
      {landingVeil !== "off" ? (
        <div
          className={`kf-home-landing-veil kf-category-flash--page-veil${
            landingVeil === "fading" ? " kf-home-landing-veil--reveal" : ""
          }`}
          style={
            landingVeil === "fading"
              ? ({ "--kf-home-landing-fade-ms": `${HOME_LANDING_FADE_MS}ms` } as CSSProperties)
              : undefined
          }
          aria-hidden
          role="presentation"
        />
      ) : null}
      <KfLocationConsentDialog
        open={locationDialogOpen}
        busy={locating}
        onClose={dismissLocationPrompt}
        onConfirm={confirmNearMeFromDialog}
        onChooseArea={() => {
          setLocationDialogOpen(false);
          openAreaPicker();
        }}
      />
      <KfLocationSheet
        open={locationSheetOpen}
        areaOnly
        onClose={() => setLocationSheetOpen(false)}
        onAreaSelected={(place: GeocodeHit) => {
          const shortLabel = place.label.split(",")[0]?.trim() || place.label;
          setLocation({
            mode: "manual",
            lat: place.latitude,
            lng: place.longitude,
            label: shortLabel,
          });
          setLocationSheetOpen(false);
          setError(null);
        }}
        areaSearchInitialQuery={location.mode === "manual" ? location.label : ""}
      />
      <div className="kf-home-search-stack">
      <section className="kf-hero kf-hero--landing kf-animate-in">
        <div className="kf-hero-bg" aria-hidden />
        <p className="kf-hero-kicker">Find local. Support local. Grow local.</p>
        <h1 className="kf-hero-title">Your next great local find is closer than you think.</h1>
        {providerPromo ? (
          <p className="kf-hero-provider-inline">
            <Link href={providerPromo.href} className="kf-hero-provider-inline-link">
              <PlusCircle className="h-4 w-4 shrink-0" aria-hidden />
              {providerPromo.label}
              <span className="kf-hero-provider-inline-badge">Free</span>
            </Link>
          </p>
        ) : null}
      </section>

      {hasActiveFilters ? (
        <div className="kf-active-filters kf-animate-in" aria-label="Active search filters">
          <p className="kf-active-filters-label">Filtering results</p>
          {query.trim() ? (
            <span className="kf-filter-chip">
              &ldquo;{query.trim()}&rdquo;
              <button
                type="button"
                className="kf-filter-chip-dismiss"
                aria-label="Clear search text"
                onClick={() => setQuery("")}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ) : null}
          {activeCategoryName ? (
            <span className="kf-filter-chip">
              {activeCategoryName}
              <button
                type="button"
                className="kf-filter-chip-dismiss"
                aria-label="Clear category filter"
                onClick={() => {
                  setCategorySlug(null);
                  void runSearch({ preferAutoExpand: true, categorySlug: null });
                }}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ) : null}
          {query.trim() && activeCategoryName ? (
            <button type="button" className="kf-filter-clear-all" onClick={clearAllFilters}>
              Clear all
            </button>
          ) : null}
        </div>
      ) : null}

      <div ref={searchPinAnchorRef} className="kf-home-search-pin-anchor" aria-hidden />
      {searchBarPin.pinned && searchBarPin.placeholderHeight > 0 ? (
        <div
          className="kf-home-search-placeholder"
          style={{ height: searchBarPin.placeholderHeight }}
          aria-hidden
        />
      ) : null}
      <div
        id="kf-home-search-sticky"
        ref={searchBarRef}
        className={`kf-home-search-sticky kf-home-search-sticky--inner${
          searchBarPin.pinned ? " kf-home-search-sticky--pinned" : ""
        }${searchBarPin.pinned && searchBarPin.hidden ? " kf-home-search-sticky--hidden" : ""}`}
      >
        <form
          className="kf-hero-search-card kf-hero-search-card--sticky kf-animate-in"
          style={{ animationDelay: "60ms" }}
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch({ preferAutoExpand: true });
          }}
          role="search"
          aria-label="Find local services"
        >
          <KfDiscoveryScopeSwitch
            scope={discoveryScope}
            locating={locating}
            areaHint={manualAreaHint}
            onSelect={handleScopeSelect}
          />
          <div className="kf-search-shell kf-search-shell--home-row kf-search-shell--suggest">
            <Search className="h-5 w-5 shrink-0 text-[var(--kf-forest)]" aria-hidden />
            <input
              id={KF_HOME_SEARCH_INPUT_ID}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Steel gates, plumber, mechanic…"
              className="kf-search-input"
              autoComplete="off"
              enterKeyHint="search"
              aria-label="Search for a service"
              aria-autocomplete="list"
            />
            <KfSearchAutocomplete
              query={query}
              enabled={dbConfigured && !loading}
              inputId={KF_HOME_SEARCH_INPUT_ID}
              onSelect={(q) => {
                setQuery(q);
                void runSearch({ preferAutoExpand: true, query: q });
              }}
            />
            {query ? (
              <button
                type="button"
                className="kf-btn kf-btn-ghost kf-search-inline-clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="submit"
              className="kf-btn kf-btn-primary kf-home-search-submit"
            >
              Search
            </button>
          </div>
          {providerPromo ? (
            <div className="kf-home-provider-cta">
              <Link href={providerPromo.href} className="kf-btn kf-btn-outline kf-home-provider-promo-btn">
                <PlusCircle className="h-5 w-5 shrink-0" aria-hidden />
                {providerPromo.label}
              </Link>
              <p className="kf-home-provider-hint">Free listing on KasiFind — no monthly fees or commissions.</p>
            </div>
          ) : null}
        </form>
      </div>

      {!usesBrowseMode ? (
        <div className="kf-hero-search-extras">
          <details className="kf-radius-disclosure">
            <summary className="kf-radius-disclosure-summary">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-[var(--kf-forest)]" aria-hidden />
              <span>
                Search distance: <strong>{radiusSummaryLabel}</strong>
              </span>
              <ChevronDown className="kf-radius-disclosure-chevron h-4 w-4 shrink-0" aria-hidden />
            </summary>
            <div className="kf-radius-field">
              <p className="text-xs text-[var(--kf-muted)]">
                Auto lists every match from nearest to farthest — no distance cut-off.
              </p>
              <div className="kf-radius-chips" role="group" aria-label="Search radius">
                <button
                  type="button"
                  onClick={() => {
                    setRadiusMode("auto");
                    void runSearch({ preferAutoExpand: true, radiusMode: "auto" });
                  }}
                  className={`kf-chip kf-radius-chip ${radiusMode === "auto" ? "kf-chip-active" : ""}`}
                >
                  Auto
                </button>
                {DISCOVERY_RADIUS_CHIPS_KM.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRadiusMode("fixed");
                      setRadiusKm(r);
                      void runSearch({
                        preferAutoExpand: false,
                        radiusKm: r,
                        radiusMode: "fixed",
                      });
                    }}
                    className={`kf-chip kf-radius-chip ${radiusMode === "fixed" && radiusKm === r ? "kf-chip-active" : ""}`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
            </div>
          </details>
        </div>
      ) : null}

      {categories.length > 0 ? (
        <section className="kf-home-categories kf-animate-in">
          <h2 className="kf-section-title">Browse by category</h2>
          <div className="kf-category-scroll" role="list">
            <button
              type="button"
              role="listitem"
              onClick={() => {
                if (categorySlug !== null) {
                  setCategorySlug(null);
                  void runSearch({ preferAutoExpand: true, categorySlug: null });
                }
              }}
              className={`kf-category-tile ${!categorySlug ? "kf-category-tile-active" : ""}`}
            >
              <span className="kf-category-icon">
                <Search className="h-5 w-5" />
              </span>
              <span className="kf-category-label">All</span>
            </button>
            {categories.map((c) => {
              const Icon = categoryIconForSlug(c.slug);
              return (
                <button
                  key={c.id}
                  type="button"
                  role="listitem"
                  onClick={() => {
                    setCategorySlug(c.slug);
                    void runSearch({ preferAutoExpand: true, categorySlug: c.slug });
                  }}
                  className={`kf-category-tile ${categorySlug === c.slug ? "kf-category-tile-active" : ""}`}
                >
                  <span className="kf-category-icon">
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="kf-category-label">{c.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
      </div>

      {error ? <div className="kf-alert-error">{error}</div> : null}

      <section id="kf-discovery-results" aria-live="polite" className="kf-home-results">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="kf-section-title">
              {usesBrowseMode ? "All providers" : "Nearby providers"}
            </h2>
            <p className="kf-section-sub mt-0.5">{resultsSubtitle.primary}</p>
            {resultsSubtitle.secondary ? (
              <p className="mt-1 text-xs text-[var(--kf-muted-fg)]">{resultsSubtitle.secondary}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-3">
          {loading && results.length === 0 ? (
            <ResultSkeletons />
          ) : results.length === 0 ? (
            <KfEmptyState
              icon={<Store className="h-6 w-6" aria-hidden />}
              title="Nobody listed here yet"
              description={
                searchMeta?.coverageExhausted
                  ? radiusMode === "auto"
                    ? "Nothing matched your search from your location. Try another category, choose a different area, or browse all listings."
                    : "KasiFind is still growing here — nothing matched within your selected distance. Try another category, choose a different area, or browse all listings."
                  : usesBrowseMode
                    ? "No listings matched your filters nationwide. Try another category or clear your search."
                    : radiusMode === "fixed"
                      ? "Nothing matched within your selected distance. Try Auto search, a wider radius, or another area."
                      : "KasiFind is still growing in this area. Try another category, choose another area, or list a business — it is free."
              }
              action={
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
                  {!usesBrowseMode && !searchMeta?.coverageExhausted && radiusMode === "fixed" ? (
                    <button
                      type="button"
                      className="kf-btn kf-btn-primary"
                      onClick={() => {
                        setRadiusMode("auto");
                        void runSearch({ preferAutoExpand: true, radiusMode: "auto" });
                      }}
                    >
                      Try auto search
                    </button>
                  ) : null}
                  {!usesBrowseMode && !searchMeta?.coverageExhausted ? (
                    <button
                      type="button"
                      className="kf-btn kf-btn-primary"
                      onClick={() => void runSearch({ preferAutoExpand: true })}
                    >
                      Search wider area
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="kf-btn kf-btn-outline"
                    onClick={() => handleScopeSelect("area")}
                  >
                    Set location
                  </button>
                  {usesBrowseMode ? null : (
                    <button
                      type="button"
                      className="kf-btn kf-btn-outline"
                      onClick={() => handleScopeSelect("nationwide")}
                    >
                      Browse nationwide
                    </button>
                  )}
                  <Link href="/list-your-business" className="kf-btn kf-btn-outline">
                    List your business
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2">
                {visibleResults.map((p, i) => (
                  <KfProviderCard
                    key={p.id}
                    provider={p}
                    serviceHint={p.services[0]?.name ?? query}
                    index={i}
                    impressionScopeKey={impressionScopeKey}
                    contactCtaLabel={contactCtaLabels.get(p.id)}
                    preserveDiscoveryScroll
                  />
                ))}
              </ul>
              {browseRemaining > 0 ? (
                <div className="mt-4 flex flex-col items-center gap-1 sm:mt-5">
                  <button
                    type="button"
                    className="kf-btn kf-btn-outline"
                    onClick={() =>
                      setVisibleResultCount((n) => nextHomeBrowseVisibleCount(n, results.length))
                    }
                  >
                    Load more providers
                  </button>
                  <p className="text-xs text-[var(--kf-muted-fg)]" aria-live="polite">
                    {browseRemaining} more to explore
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
