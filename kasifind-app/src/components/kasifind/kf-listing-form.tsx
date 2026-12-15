"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, ArrowRight, Camera, Loader2 } from "lucide-react";
import {
  kfAddListingPhoto,
  kfRemoveListingPhoto,
  kfSetListingCoverPhoto,
  kfSignOutProvider,
  kfUpsertListing,
} from "@/lib/kasifind/actions";
import {
  kfAdminDirectAddListingPhoto,
  kfAdminDirectRemoveListingPhoto,
  kfAdminDirectSetListingCoverPhoto,
  kfAdminDirectUpsertListing,
} from "@/lib/kasifind/admin-listing-edit-actions";
import {
  kfAdminAssistedAddListingPhoto,
  kfAdminAssistedRemoveListingPhoto,
  kfAdminAssistedSetListingCoverPhoto,
  kfAdminAssistedUpsertListing,
} from "@/lib/kasifind/listing-assistance-actions";
import {
  publishLocationErrorMessage,
  requestCurrentPositionForPublish,
} from "@/lib/kasifind/request-current-position";
import { KfWizardLocationStep } from "@/components/kasifind/kf-wizard-location-step";
import { KfWorkPhotoGallery } from "@/components/kasifind/kf-work-photo-gallery";
import { KfEmptyState } from "@/components/kasifind/kf-empty-state";
import { KfProfilePhotoField } from "@/components/kasifind/kf-profile-photo-field";
import { KfWorkPhotoUploadField } from "@/components/kasifind/kf-work-photo-upload-field";
import { KfWizardPhotosProgress } from "@/components/kasifind/kf-wizard-photos-progress";
import {
  KfFormStepper,
  LISTING_FORM_STEPS,
} from "@/components/kasifind/kf-form-stepper";
import { KfListingWizardPreview } from "@/components/kasifind/kf-listing-wizard-preview";
import { KfWizardServiceSuggestions } from "@/components/kasifind/kf-wizard-service-suggestions";
import { KfPublishSuccessScreen } from "@/components/kasifind/kf-publish-success-screen";
import { useListingAssistance } from "@/components/kasifind/kf-listing-assistance-provider";
import { readCompletenessFromListingForm } from "@/lib/kasifind/listing-assistance-prompt";
import {
  applyGuestListingDraft,
  readGuestListingDraft,
  writeGuestListingDraftFromForm,
} from "@/lib/kasifind/guest-listing-draft";
import { KfGuestListingRegisterPanel } from "@/components/kasifind/kf-guest-listing-register-panel";
import { KfGuestListingPhotosPanel } from "@/components/kasifind/kf-guest-listing-photos-panel";
import type { GuestPendingPhotos } from "@/lib/kasifind/guest-listing-pending-photos";
import { KfHelpLabel, KfHelpLegend, KfHelpTooltip } from "@/components/kasifind/kf-help-tooltip";
import { useKfToast } from "@/components/kasifind/kf-toast";
import type { KfCategory } from "@/components/kasifind/types";
import { LISTING_WIZARD_HELP } from "@/lib/kasifind/listing-wizard-help-copy";
import { parseListingServiceLines } from "@/lib/kasifind/listing-upsert-shared";

type ListingData = {
  displayName: string;
  description: string;
  phone: string;
  whatsapp: string | null;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  hideExactLocation: boolean;
  priceHint: string | null;
  hoursNote: string | null;
  status: string;
  moderationStatus: string;
  categoryIds: string[];
  services: string[];
  photos: { id: string; url: string }[];
  profileImageUrl: string | null;
  listingId: string | null;
};

const LAST_STEP = LISTING_FORM_STEPS.length - 1;

const ADMIN_MOBILE_MQ = "(max-width: 1023px)";

function subscribeAdminMobileMq(onStoreChange: () => void) {
  const mq = window.matchMedia(ADMIN_MOBILE_MQ);
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getAdminMobileMqSnapshot() {
  return window.matchMedia(ADMIN_MOBILE_MQ).matches;
}

function listingCategoryOptions(categories: KfCategory[]) {
  const options: { id: string; name: string; subcategory: boolean }[] = [];
  for (const parent of categories) {
    options.push({ id: parent.id, name: parent.name, subcategory: false });
    for (const child of parent.children) {
      options.push({ id: child.id, name: child.name, subcategory: true });
    }
  }
  return options;
}

function useAdminMobileUnfold(adminEmbedded: boolean) {
  const isAdminMobile = useSyncExternalStore(
    subscribeAdminMobileMq,
    getAdminMobileMqSnapshot,
    () => false
  );
  return adminEmbedded && isAdminMobile;
}

function stepPanelClass(active: boolean) {
  return active ? "kf-form-section kf-wizard-step-panel" : "kf-form-section";
}

function validateWizardStep(form: HTMLFormElement, step: number, toastError: (msg: string) => void): boolean {
  const panel = form.querySelector(`[data-wizard-step="${step}"]`);
  if (!panel) return true;

  const fields = panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input:not([type=hidden]):not([type=file]), textarea, select"
  );
  for (const field of fields) {
    if (!field.checkValidity()) {
      field.reportValidity();
      return false;
    }
  }

  if (step === 1) {
    const confirmed = form.querySelector('input[name="locationConfirmed"]') as HTMLInputElement | null;
    if (confirmed?.value !== "true") {
      toastError("Place your pin on the map or use My location.");
      return false;
    }
  }

  if (step === 2) {
    const checked = form.querySelectorAll('input[name="categoryId"]:checked').length;
    if (checked === 0) {
      toastError("Select at least one category.");
      return false;
    }
    const servicesField = form.querySelector('textarea[name="services"]') as HTMLTextAreaElement | null;
    const serviceLines = parseListingServiceLines(servicesField?.value ?? "");
    if (serviceLines.length === 0) {
      toastError("Add at least one service — one per line.");
      servicesField?.focus();
      return false;
    }
  }

  return true;
}

export function KfListingForm({
  categories,
  listing,
  userEmail,
  guestMode = false,
  adminAssist,
  adminEdit,
}: {
  categories: KfCategory[];
  listing: ListingData | null;
  userEmail: string;
  guestMode?: boolean;
  adminAssist?: { assistanceRequestId: string };
  adminEdit?: { listingId: string };
}) {
  const router = useRouter();
  const listingAssistance = useListingAssistance();
  const adminEmbedded = Boolean(adminAssist || adminEdit);
  const adminMobileUnfold = useAdminMobileUnfold(adminEmbedded);
  const upsertListing = adminAssist
    ? kfAdminAssistedUpsertListing
    : adminEdit
      ? kfAdminDirectUpsertListing
      : kfUpsertListing;
  const addListingPhoto = adminAssist
    ? kfAdminAssistedAddListingPhoto
    : adminEdit
      ? kfAdminDirectAddListingPhoto
      : kfAddListingPhoto;
  const removeListingPhoto = adminAssist
    ? kfAdminAssistedRemoveListingPhoto
    : adminEdit
      ? kfAdminDirectRemoveListingPhoto
      : kfRemoveListingPhoto;
  const setCoverListingPhoto = adminAssist
    ? kfAdminAssistedSetListingCoverPhoto
    : adminEdit
      ? kfAdminDirectSetListingCoverPhoto
      : kfSetListingCoverPhoto;
  const coverPhotoId = listing?.photos[0]?.id ?? null;
  const toast = useKfToast();
  const formRef = useRef<HTMLFormElement>(null);
  const publishSubmitRef = useRef<HTMLButtonElement>(null);
  const flowBodyRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishComplete, setPublishComplete] = useState(false);
  const [publishedListingId, setPublishedListingId] = useState<string | null>(
    listing?.listingId ?? null
  );
  const [locatingPublish, setLocatingPublish] = useState(false);
  const [removingPhotoId, setRemovingPhotoId] = useState<string | null>(null);
  const [settingCoverPhotoId, setSettingCoverPhotoId] = useState<string | null>(null);
  const [guestPendingPhotos, setGuestPendingPhotos] = useState<GuestPendingPhotos>({
    profileFile: null,
    workFiles: [],
  });
  const [guestRegisterOpen, setGuestRegisterOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const stepIsHidden = (step: number) => !adminMobileUnfold && activeStep !== step;

  const defaultServices = listing?.services.join("\n") ?? "";
  const formBusy = pending || locatingPublish || savingDraft;
  const photoCount =
    listing?.photos.length ??
    (guestMode && !listing?.listingId ? guestPendingPhotos.workFiles.length : 0);
  const hasProfilePhoto =
    Boolean(listing?.profileImageUrl) ||
    (guestMode && !listing?.listingId && Boolean(guestPendingPhotos.profileFile));

  useEffect(() => {
    if (adminEmbedded) return undefined;
    document.body.classList.add("kf-listing-flow-active");
    return () => document.body.classList.remove("kf-listing-flow-active");
  }, [adminEmbedded]);

  useEffect(() => {
    if (!guestMode || listing?.listingId) return;
    const form = formRef.current;
    if (!form) return;
    const draft = readGuestListingDraft();
    if (draft) applyGuestListingDraft(form, draft);
  }, [guestMode, listing?.listingId]);

  useEffect(() => {
    if (adminEmbedded) return;
    requestAnimationFrame(scrollActiveStepPanel);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroll after step DOM updates
  }, [activeStep, adminEmbedded]);

  useEffect(() => {
    if (activeStep !== 1) return;
    const t = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 120);
    return () => window.clearTimeout(t);
  }, [activeStep]);

  const scrollActiveStepPanel = () => {
    const head = flowBodyRef.current?.previousElementSibling;
    if (head instanceof HTMLElement) {
      head.scrollIntoView({ block: "start", behavior: "auto" });
      return;
    }
    flowBodyRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  };

  useEffect(() => {
    if (adminEmbedded) return undefined;
    const scrollRoot = flowBodyRef.current;
    if (!scrollRoot) return undefined;

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("input:not([type=hidden]), textarea, select")) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "auto" });
      }, 280);
    };

    scrollRoot.addEventListener("focusin", onFocusIn);
    return () => scrollRoot.removeEventListener("focusin", onFocusIn);
  }, [activeStep, adminEmbedded]);

  const goToStep = (index: number) => {
    if (index < 0 || index > LAST_STEP) return;
    setActiveStep(index);
  };

  const persistDraftIfNeeded = async (form: HTMLFormElement): Promise<boolean> => {
    if (listing?.listingId) return true;
    if (guestMode) {
      writeGuestListingDraftFromForm(form);
      return true;
    }
    const confirmed =
      (form.querySelector('input[name="locationConfirmed"]') as HTMLInputElement | null)?.value ===
      "true";
    if (!confirmed) return true;

    for (let step = 0; step <= activeStep; step += 1) {
      if (!validateWizardStep(form, step, toast.error)) {
        goToStep(step);
        return false;
      }
    }

    const formData = new FormData(form);
    formData.set("publish", "false");
    setSavingDraft(true);
    try {
      if (adminAssist) formData.set("assistanceRequestId", adminAssist.assistanceRequestId);
      if (adminEdit) formData.set("adminEditListingId", adminEdit.listingId);
      const result = await upsertListing(formData);
      if ("error" in result && result.error) {
        toast.error(result.error);
        return false;
      }
      router.refresh();
      return true;
    } finally {
      setSavingDraft(false);
    }
  };

  const goNext = () => {
    const form = formRef.current;
    if (!form) return;
    if (!validateWizardStep(form, activeStep, toast.error)) return;

    const advance = () => goToStep(Math.min(activeStep + 1, LAST_STEP));

    if ((!listing?.listingId && activeStep >= 1) || (guestMode && !listing?.listingId && activeStep >= 1)) {
      startTransition(async () => {
        const ok = await persistDraftIfNeeded(form);
        if (ok) advance();
      });
      return;
    }

    advance();
  };

  const goBack = () => goToStep(Math.max(activeStep - 1, 0));

  const requestPublish = () => {
    const form = formRef.current;
    const submitter = publishSubmitRef.current;
    if (!form || !submitter) return;
    form.requestSubmit(submitter);
  };

  const submitListing = (formData: FormData) => {
    startTransition(async () => {
      const publish = formData.get("publish") === "true";
      if (adminAssist) formData.set("assistanceRequestId", adminAssist.assistanceRequestId);
      if (adminEdit) formData.set("adminEditListingId", adminEdit.listingId);
      const result = await upsertListing(formData);
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      const id =
        "listingId" in result && typeof result.listingId === "string"
          ? result.listingId
          : listing?.listingId ?? null;
      if (adminAssist || adminEdit) {
        toast.success("Listing updated for this provider.");
        router.refresh();
        return;
      }
      if (publish) {
        setPublishedListingId(id);
        setPublishComplete(true);
        requestAnimationFrame(scrollActiveStepPanel);
      }
      router.refresh();
    });
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const publish =
      submitter instanceof HTMLButtonElement &&
      submitter.name === "publish" &&
      submitter.value === "true";

    if (publish) {
      for (let step = 0; step <= 2; step += 1) {
        if (!validateWizardStep(form, step, toast.error)) {
          goToStep(step);
          return;
        }
      }
    } else if (adminEmbedded && adminMobileUnfold) {
      for (let step = 0; step < LAST_STEP; step += 1) {
        if (!validateWizardStep(form, step, toast.error)) {
          goToStep(step);
          document.getElementById(LISTING_FORM_STEPS[step]?.id)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
          return;
        }
      }
    } else if (!validateWizardStep(form, activeStep, toast.error)) {
      return;
    }

    if (publish && listingAssistance && !adminAssist) {
      const completeness = readCompletenessFromListingForm(
        form,
        photoCount,
        Boolean(listing?.profileImageUrl)
      );
      const choice = await listingAssistance.offerHelpBeforePublish(completeness);
      if (choice === "help" || choice === "cancel") return;
    }

    const formData = new FormData(form);
    formData.set("publish", publish ? "true" : "false");

    const hideExactLocation = formData.get("hideExactLocation") !== "false";

    if (publish && !hideExactLocation) {
      setLocatingPublish(true);
      const position = await requestCurrentPositionForPublish();
      setLocatingPublish(false);
      if (position.ok === false) {
        toast.error(publishLocationErrorMessage(position.reason));
        goToStep(1);
        return;
      }
      const latInput = form.elements.namedItem("latitude") as HTMLInputElement | null;
      const lngInput = form.elements.namedItem("longitude") as HTMLInputElement | null;
      if (latInput) latInput.value = String(position.latitude);
      if (lngInput) lngInput.value = String(position.longitude);
      formData.set("latitude", String(position.latitude));
      formData.set("longitude", String(position.longitude));
      formData.set("locationConfirmed", "true");
    }

    if (formData.get("locationConfirmed") !== "true") {
      toast.error("Set your area on the map before saving.");
      goToStep(1);
      return;
    }

    if (guestMode && !listing?.listingId) {
      setGuestRegisterOpen(true);
      requestAnimationFrame(() => {
        document.getElementById("kf-guest-register-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return;
    }

    submitListing(formData);
  };

  if (publishComplete) {
    return <KfPublishSuccessScreen listingId={publishedListingId} />;
  }

  return (
    <div
      className={`kf-listing-flow kf-classic-wizard${adminEmbedded ? " kf-listing-flow--embedded" : ""}${adminMobileUnfold ? " kf-listing-flow--embedded-unfold" : ""}`}
      data-active-step={activeStep}
    >
      <header className="kf-listing-flow-head kf-classic-wizard-head">
        <KfFormStepper
          steps={LISTING_FORM_STEPS}
          activeIndex={activeStep}
          unlockAllSteps={adminMobileUnfold}
          onStepClick={(index) => {
            if (adminMobileUnfold) {
              goToStep(index);
              const el = document.getElementById(LISTING_FORM_STEPS[index]?.id);
              el?.scrollIntoView({ behavior: "smooth", block: "start" });
              return;
            }
            if (index <= activeStep) goToStep(index);
          }}
        />
        {listing?.listingId &&
          listing.moderationStatus === "PENDING" &&
          listing.status === "PUBLISHED" && (
            <p className="kf-listing-flow-banner" role="status">
              Your listing is awaiting moderation before it appears in search.
            </p>
          )}
        {listing?.listingId && activeStep !== LAST_STEP ? (
          <Link href={`/providers/${listing.listingId}`} className="kf-listing-flow-preview">
            Preview live listing
          </Link>
        ) : null}
      </header>

      <div ref={flowBodyRef} className="kf-listing-flow-body kf-classic-wizard-body">
        <form
          ref={formRef}
          id="kf-listing-form"
          className="kf-card kf-wizard-card rounded-2xl p-4 sm:p-5"
          onSubmit={(e) => void handleFormSubmit(e)}
        >
        {adminAssist ? (
          <input type="hidden" name="assistanceRequestId" value={adminAssist.assistanceRequestId} />
        ) : null}
        {adminEdit ? (
          <input type="hidden" name="adminEditListingId" value={adminEdit.listingId} />
        ) : null}
        <section
          id="kf-step-business"
          data-wizard-step="0"
          className={stepPanelClass(activeStep === 0)}
          hidden={stepIsHidden(0)}
        >
          <p className="kf-wizard-step-lead">How neighbours will recognise your business.</p>
          <div className="kf-wizard-fields">
            <label className="kf-label">
              <KfHelpLabel
                title={LISTING_WIZARD_HELP.displayName.title}
                content={LISTING_WIZARD_HELP.displayName.content}
              >
                Trading / display name
              </KfHelpLabel>
              <input
                name="displayName"
                required
                defaultValue={listing?.displayName ?? ""}
                className="kf-input kf-input-compact mt-1"
                placeholder="e.g. Sipho Steel Works"
                autoComplete="organization"
              />
            </label>
            <label className="kf-label">
              <KfHelpLabel
                title={LISTING_WIZARD_HELP.description.title}
                content={LISTING_WIZARD_HELP.description.content}
              >
                About your business
              </KfHelpLabel>
              <textarea
                name="description"
                required
                minLength={20}
                rows={3}
                defaultValue={listing?.description ?? ""}
                className="kf-input kf-input-compact kf-listing-flow-textarea mt-1"
                placeholder="What you do, areas you cover, what makes you reliable…"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="kf-label">
                <KfHelpLabel title={LISTING_WIZARD_HELP.phone.title} content={LISTING_WIZARD_HELP.phone.content}>
                  Phone
                </KfHelpLabel>
                <input
                  name="phone"
                  required
                  defaultValue={listing?.phone ?? ""}
                  className="kf-input kf-input-compact mt-1"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </label>
              <label className="kf-label">
                <KfHelpLabel
                  title={LISTING_WIZARD_HELP.whatsapp.title}
                  content={LISTING_WIZARD_HELP.whatsapp.content}
                >
                  WhatsApp <span className="font-normal text-[var(--kf-muted)]">(optional)</span>
                </KfHelpLabel>
                <input
                  name="whatsapp"
                  defaultValue={listing?.whatsapp ?? ""}
                  className="kf-input kf-input-compact mt-1"
                  inputMode="tel"
                />
              </label>
            </div>
          </div>
        </section>

        <section
          id="kf-step-location"
          data-wizard-step="1"
          className={stepPanelClass(activeStep === 1)}
          hidden={stepIsHidden(1)}
        >
          <KfWizardLocationStep
            defaultLocationLabel={listing?.locationLabel ?? ""}
            initialLatitude={listing?.latitude ?? null}
            initialLongitude={listing?.longitude ?? null}
            initialHideExactLocation={listing?.hideExactLocation ?? true}
            showMap={!adminMobileUnfold}
            mapInteractive={!adminMobileUnfold}
          />
        </section>

        <section
          id="kf-step-services"
          data-wizard-step="2"
          className={stepPanelClass(activeStep === 2)}
          hidden={stepIsHidden(2)}
        >
          <p className="kf-wizard-step-lead">Pick categories and list what you offer — search uses these words.</p>
          <div className="kf-wizard-fields">
            <fieldset className="kf-wizard-fieldset kf-wizard-fieldset--categories">
              <KfHelpLegend
                title={LISTING_WIZARD_HELP.categories.title}
                content={LISTING_WIZARD_HELP.categories.content}
              >
                Categories
              </KfHelpLegend>
              <div className="kf-wizard-category-scroll">
                <div
                  className={`kf-wizard-category-grid mt-2 grid gap-2 ${
                    adminEmbedded ? "kf-wizard-category-grid--embedded grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  {listingCategoryOptions(categories).map((c) => (
                    <label
                      key={c.id}
                      className={`kf-category-check${c.subcategory ? " kf-category-check--sub" : ""}`}
                    >
                      <input
                        type="checkbox"
                        name="categoryId"
                        value={c.id}
                        defaultChecked={listing?.categoryIds.includes(c.id)}
                      />
                      <span className="kf-category-check-label">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>
            <KfWizardServiceSuggestions formId="kf-listing-form" categories={categories} />
            <label className="kf-label kf-wizard-services-field">
              <KfHelpLabel title={LISTING_WIZARD_HELP.services.title} content={LISTING_WIZARD_HELP.services.content}>
                Services <span className="font-normal text-[var(--kf-muted)]">(one per line, at least one)</span>
              </KfHelpLabel>
              <textarea
                name="services"
                rows={4}
                required
                defaultValue={defaultServices}
                placeholder={"e.g. Gate installation\nBurglar bars\nWelding repairs"}
                className="kf-input kf-input-compact kf-listing-flow-textarea mt-1 text-sm"
              />
            </label>
            <details className="kf-wizard-optional">
              <summary>Price & hours (optional)</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="kf-label">
                  Price hint
                  <input
                    name="priceHint"
                    defaultValue={listing?.priceHint ?? ""}
                    placeholder="From R800 / gate"
                    className="kf-input kf-input-compact mt-1"
                  />
                </label>
                <label className="kf-label">
                  Hours
                  <input
                    name="hoursNote"
                    defaultValue={listing?.hoursNote ?? ""}
                    className="kf-input kf-input-compact mt-1"
                    placeholder="Mon–Sat 8am–5pm"
                  />
                </label>
              </div>
            </details>
          </div>
        </section>

        <section
          id="kf-step-photos"
          data-wizard-step="3"
          className={`${stepPanelClass(activeStep === 3)} kf-wizard-photos-step`}
          hidden={stepIsHidden(3)}
        >
          <p className="kf-wizard-step-lead kf-wizard-step-lead--photos">
            Add your logo or profile photo and photos of your work — customers choose with their eyes.
          </p>
          <KfWizardPhotosProgress workCount={photoCount} hasProfile={hasProfilePhoto} />
          <p className="kf-wizard-photos-nudge" role="note">
            <span className="kf-wizard-photos-help-row">
              <span>
                Listings with <strong>4+ photos</strong> of real work get significantly more enquiries.
              </span>
              <KfHelpTooltip
                title={LISTING_WIZARD_HELP.photoTips.title}
                content={LISTING_WIZARD_HELP.photoTips.content}
              />
            </span>
          </p>
          {guestMode && !listing?.listingId ? (
            <KfGuestListingPhotosPanel pending={guestPendingPhotos} onChange={setGuestPendingPhotos} />
          ) : (
            <>
          {listing?.listingId ? (
            <>
              <div className="kf-wizard-photos-card">
                <div className="kf-wizard-photos-card-section kf-wizard-photos-card-section--profile">
                  <div className="kf-profile-photo-field--flow">
                    <KfProfilePhotoField
                      listingId={listing.listingId}
                      profileImageUrl={listing.profileImageUrl ?? null}
                      disabled={formBusy}
                      wizardFormRef={formRef}
                      assistanceRequestId={adminAssist?.assistanceRequestId}
                      adminEditListingId={adminEdit?.listingId}
                    />
                  </div>
                </div>
                {photoCount === 0 ? (
                  <div className="kf-wizard-photos-card-section kf-wizard-photos-card-section--work">
                    <p className="kf-wizard-photos-work-title">
                      <span className="kf-wizard-photos-help-row">
                        <span>Photos of your work</span>
                        <KfHelpTooltip
                          title={LISTING_WIZARD_HELP.workPhotos.title}
                          content={LISTING_WIZARD_HELP.workPhotos.content}
                        />
                      </span>
                    </p>
                    <p className="kf-wizard-photos-work-hint">
                      Pick several at once from your phone — finished jobs, team on site, or before &amp; after.
                    </p>
                    <KfWorkPhotoUploadField
                      variant="wizard"
                      className="kf-wizard-work-upload-cta"
                      existingPhotoCount={photoCount}
                      disabled={formBusy}
                      assistanceRequestId={adminAssist?.assistanceRequestId}
                      adminEditListingId={adminEdit?.listingId}
                      addListingPhoto={addListingPhoto}
                      onPhotoAttached={() => router.refresh()}
                    />
                  </div>
                ) : null}
              </div>
              {photoCount > 0 ? (
                <>
                  <p className="kf-wizard-cover-hint text-xs text-[var(--kf-muted)]">
                    The <strong>cover</strong> photo appears on search cards and first in your gallery — tap{" "}
                    <strong>Set cover</strong> on any shot.
                  </p>
                <KfWorkPhotoGallery
                  priorityFirst
                  photos={listing.photos.map((p) => ({ id: p.id, src: p.url, alt: "Your work photo" }))}
                  coverPhotoKey={coverPhotoId}
                  settingCoverPhotoKey={settingCoverPhotoId}
                  removeDisabled={pending || Boolean(settingCoverPhotoId)}
                  removingPhotoId={removingPhotoId}
                  onSetCoverPhoto={(photoId) => {
                    setSettingCoverPhotoId(photoId);
                    startTransition(async () => {
                      try {
                        const fd = new FormData();
                        fd.set("photoId", photoId);
                        if (adminAssist) fd.set("assistanceRequestId", adminAssist.assistanceRequestId);
                        if (adminEdit) fd.set("adminEditListingId", adminEdit.listingId);
                        const result = await setCoverListingPhoto(fd);
                        if ("error" in result && result.error) toast.error(result.error);
                        else {
                          toast.success("Cover photo updated.");
                          router.refresh();
                        }
                      } finally {
                        setSettingCoverPhotoId(null);
                      }
                    });
                  }}
                  onRemovePhoto={(photoId) => {
                    setRemovingPhotoId(photoId);
                    startTransition(async () => {
                      try {
                        const fd = new FormData();
                        fd.set("photoId", photoId);
                        if (adminAssist) fd.set("assistanceRequestId", adminAssist.assistanceRequestId);
                        if (adminEdit) fd.set("adminEditListingId", adminEdit.listingId);
                        const result = await removeListingPhoto(fd);
                        if ("error" in result && result.error) toast.error(result.error);
                        else {
                          toast.success("Photo removed.");
                          router.refresh();
                        }
                      } finally {
                        setRemovingPhotoId(null);
                      }
                    });
                  }}
                />
                </>
              ) : null}
              {photoCount > 0 ? (
                <KfWorkPhotoUploadField
                  variant="wizard"
                  existingPhotoCount={photoCount}
                  disabled={formBusy}
                  assistanceRequestId={adminAssist?.assistanceRequestId}
                  adminEditListingId={adminEdit?.listingId}
                  addListingPhoto={addListingPhoto}
                  onPhotoAttached={() => router.refresh()}
                />
              ) : null}
            </>
          ) : (
            <KfEmptyState
              compact
              icon={<Camera className="h-5 w-5" aria-hidden />}
              title="Complete location first"
              description="Set your area on the map on the Location step, then return here to upload photos."
            />
          )}
            </>
          )}
        </section>

        <section
          id="kf-step-publish"
          data-wizard-step="4"
          className={stepPanelClass(activeStep === LAST_STEP)}
          hidden={stepIsHidden(LAST_STEP)}
        >
          <div className="kf-wizard-publish-help">
            <span>Ready to publish?</span>
            <KfHelpTooltip
              title={LISTING_WIZARD_HELP.publish.title}
              content={LISTING_WIZARD_HELP.publish.content}
            />
          </div>
          <KfListingWizardPreview
            formRef={formRef}
            categories={categories}
            listingId={listing?.listingId ?? null}
            listingWorkPhotoUrls={listing?.photos.map((p) => p.url) ?? []}
            profileImageUrl={listing?.profileImageUrl ?? null}
            guestPendingPhotos={guestMode ? guestPendingPhotos : undefined}
            workPhotoCount={photoCount}
            hasProfilePhoto={hasProfilePhoto}
            onGoToStep={goToStep}
          />
          <button
            ref={publishSubmitRef}
            type="submit"
            name="publish"
            value="true"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
          >
            Publish for review
          </button>
          {guestMode && !listing?.listingId && guestRegisterOpen ? (
            <div id="kf-guest-register-panel" className="mt-6">
              <KfGuestListingRegisterPanel
                formRef={formRef}
                pendingPhotos={guestPendingPhotos}
                onCancel={() => setGuestRegisterOpen(false)}
                onComplete={({ published }) => {
                  setGuestRegisterOpen(false);
                  setGuestPendingPhotos({ profileFile: null, workFiles: [] });
                  if (published) {
                    toast.success(
                      "Submitted for review — we usually approve within 1–2 business days."
                    );
                  }
                  router.push("/account/insights");
                }}
              />
            </div>
          ) : null}
        </section>
        {adminEmbedded && adminMobileUnfold ? (
          <div className="kf-admin-embedded-save-bar">
            <button type="submit" className="kf-btn kf-btn-primary w-full min-h-[2.75rem]" disabled={formBusy}>
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                "Save listing changes"
              )}
            </button>
            <p className="kf-admin-embedded-save-hint">
              Saves edits for the provider. Use Approve above when the listing is ready to go live.
            </p>
          </div>
        ) : null}
        </form>
      </div>

      <footer
        className={`kf-listing-flow-foot kf-classic-wizard-foot${adminMobileUnfold ? " kf-listing-flow-foot--admin-unfold" : ""}`}
        hidden={adminMobileUnfold ? true : undefined}
      >
        <nav className="kf-wizard-nav kf-listing-flow-nav" aria-label="Listing steps">
          {activeStep > 0 ? (
            <button
              type="button"
              className="kf-btn kf-btn-outline min-h-[2.75rem] flex-1"
              onClick={goBack}
              disabled={formBusy}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </button>
          ) : (
            <span aria-hidden />
          )}

          {activeStep < LAST_STEP ? (
            <button
              type="button"
              className="kf-btn kf-btn-primary min-h-[2.75rem] flex-1"
              onClick={goNext}
              disabled={formBusy}
            >
              {savingDraft ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Continuing…
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="kf-btn kf-btn-primary min-h-[2.75rem] flex-1"
              onClick={requestPublish}
              disabled={formBusy || (guestMode && !listing?.listingId && guestRegisterOpen)}
            >
              {locatingPublish ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Getting location…
                </>
              ) : pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Submitting…
                </>
              ) : (
                <>
                  Publish for review
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </>
              )}
            </button>
          )}
        </nav>
        {adminEmbedded ? null : (
          <p className="kf-listing-flow-account">
            {userEmail}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                startTransition(async () => {
                  await kfSignOutProvider();
                  router.push("/");
                  router.refresh();
                });
              }}
            >
              Sign out
            </button>
          </p>
        )}
      </footer>
    </div>
  );
}
