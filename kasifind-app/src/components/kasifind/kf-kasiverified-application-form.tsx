"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import {
  KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS,
  KASI_VERIFIED_REFERENCE_MAX,
  KASI_VERIFIED_REFERENCE_MIN,
} from "@/lib/kasifind/kasiverified-application-config";
import { kfSubmitKasiVerifiedApplication } from "@/lib/kasifind/kasiverified-application-actions";
import {
  kasiVerifiedFileAccept,
  uploadKasiVerifiedDocument,
  type KasiVerifiedStagedUpload,
} from "@/lib/kasifind/kasiverified-upload-client";

type FormDefaults = {
  refName1?: string;
  refName2?: string;
  refName3?: string;
  refPhone1?: string;
  refPhone2?: string;
  refPhone3?: string;
  socialFacebook?: string;
  socialInstagram?: string;
  socialWebsite?: string;
  socialOther?: string;
};

type UploadSlot = {
  label: string;
  kind: "IDENTITY" | "SUPPORTING";
  staged: KasiVerifiedStagedUpload | null;
  progress: number | null;
  error: string | null;
};

export function KfKasiVerifiedApplicationForm({ defaults = {} }: { defaults?: FormDefaults }) {
  const router = useRouter();
  const [refs, setRefs] = useState({
    refName1: defaults.refName1 ?? "",
    refPhone1: defaults.refPhone1 ?? "",
    refName2: defaults.refName2 ?? "",
    refPhone2: defaults.refPhone2 ?? "",
    refName3: defaults.refName3 ?? "",
    refPhone3: defaults.refPhone3 ?? "",
  });
  const [social, setSocial] = useState({
    socialFacebook: defaults.socialFacebook ?? "",
    socialInstagram: defaults.socialInstagram ?? "",
    socialWebsite: defaults.socialWebsite ?? "",
    socialOther: defaults.socialOther ?? "",
  });
  const [identitySlot, setIdentitySlot] = useState<UploadSlot>({
    label: "Identity document",
    kind: "IDENTITY",
    staged: null,
    progress: null,
    error: null,
  });
  const [supporting, setSupporting] = useState<UploadSlot[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  const accept = kasiVerifiedFileAccept();
  const stagedDocuments = useMemo(() => {
    const docs: KasiVerifiedStagedUpload[] = [];
    if (identitySlot.staged) docs.push(identitySlot.staged);
    for (const s of supporting) {
      if (s.staged) docs.push(s.staged);
    }
    return docs;
  }, [identitySlot.staged, supporting]);

  async function handleFilePick(
    file: File,
    kind: "IDENTITY" | "SUPPORTING",
    index?: number
  ) {
    setFormError(null);
    const setIdentity = () => {
      setIdentitySlot((s) => ({ ...s, progress: 0, error: null, staged: null }));
    };
    const setSupportingAt = (i: number) => {
      setSupporting((list) =>
        list.map((slot, j) => (j === i ? { ...slot, progress: 0, error: null, staged: null } : slot))
      );
    };

    if (kind === "IDENTITY") setIdentity();
    else if (typeof index === "number") setSupportingAt(index);

    try {
      const staged = await uploadKasiVerifiedDocument(file, kind, (pct) => {
        if (kind === "IDENTITY") {
          setIdentitySlot((s) => ({ ...s, progress: pct }));
        } else if (typeof index === "number") {
          setSupporting((list) =>
            list.map((slot, j) => (j === index ? { ...slot, progress: pct } : slot))
          );
        }
      });
      if (kind === "IDENTITY") {
        setIdentitySlot((s) => ({ ...s, staged, progress: null, error: null }));
      } else if (typeof index === "number") {
        setSupporting((list) =>
          list.map((slot, j) =>
            j === index ? { ...slot, staged, progress: null, error: null } : slot
          )
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      if (kind === "IDENTITY") {
        setIdentitySlot((s) => ({ ...s, progress: null, error: message }));
      } else if (typeof index === "number") {
        setSupporting((list) =>
          list.map((slot, j) => (j === index ? { ...slot, progress: null, error: message } : slot))
        );
      }
    }
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setFormError(null);
        if (!identitySlot.staged) {
          setFormError("Upload your identity document before submitting.");
          return;
        }
        startTransition(async () => {
          const fd = new FormData();
          Object.entries(refs).forEach(([k, v]) => fd.set(k, v));
          Object.entries(social).forEach(([k, v]) => fd.set(k, v));
          fd.set("stagedDocuments", JSON.stringify(stagedDocuments));
          const result = await kfSubmitKasiVerifiedApplication(fd);
          if ("error" in result && result.error) {
            setFormError(result.error);
            return;
          }
          setSuccess(true);
          router.refresh();
          router.push("/account/insights");
        });
      }}
    >
      {success ? (
        <p className="kf-alert-info text-sm" role="status">
          Application submitted. We&apos;ll review it and update your Business hub — approval is not
          guaranteed.
        </p>
      ) : null}

      {formError ? (
        <p className="text-sm text-red-700" role="alert">
          {formError}
        </p>
      ) : null}

      <section className="kf-card space-y-3 p-4">
        <h2 className="text-base font-semibold text-[var(--kf-charcoal)]">Identity document</h2>
        <p className="text-sm leading-relaxed text-[var(--kf-muted)]">
          Required. We use this only to confirm who is applying. It is stored securely and is not shown
          on your public listing. PDF, JPG, or PNG up to 10MB.
        </p>
        <label className="kf-btn kf-btn-secondary inline-flex cursor-pointer text-sm">
          <Upload className="mr-2 h-4 w-4" aria-hidden />
          {identitySlot.staged ? "Replace file" : "Upload identity document"}
          <input
            type="file"
            className="sr-only"
            accept={accept}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleFilePick(file, "IDENTITY");
            }}
          />
        </label>
        {identitySlot.progress !== null ? (
          <p className="text-xs text-[var(--kf-muted)]">Uploading… {identitySlot.progress}%</p>
        ) : null}
        {identitySlot.staged ? (
          <p className="flex items-center gap-2 text-sm text-[var(--kf-forest)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            {identitySlot.staged.originalName}
          </p>
        ) : null}
        {identitySlot.error ? <p className="text-sm text-red-700">{identitySlot.error}</p> : null}
      </section>

      <section className="kf-card space-y-4 p-4">
        <h2 className="text-base font-semibold text-[var(--kf-charcoal)]">Previous client references</h2>
        <p className="text-sm leading-relaxed text-[var(--kf-muted)]">
          Required: at least {KASI_VERIFIED_REFERENCE_MIN}, up to {KASI_VERIFIED_REFERENCE_MAX}. We may
          contact them to confirm they have used your services. Reference {KASI_VERIFIED_REFERENCE_MAX} is
          optional.
        </p>
        {[1, 2, 3].map((n) => {
          const optional = n === 3;
          return (
            <fieldset key={n} className="space-y-2 rounded-xl border border-[var(--kf-stone)] p-3">
              <legend className="px-1 text-sm font-semibold">
                Reference {n}
                {optional ? " (optional)" : ""}
              </legend>
              <label className="kf-label block text-sm">
                Full name
                <input
                  className="kf-input mt-1 w-full"
                  name={`refName${n}`}
                  autoComplete="name"
                  maxLength={120}
                  value={n === 1 ? refs.refName1 : n === 2 ? refs.refName2 : refs.refName3}
                  onChange={(e) =>
                    setRefs((r) =>
                      n === 1
                        ? { ...r, refName1: e.target.value }
                        : n === 2
                          ? { ...r, refName2: e.target.value }
                          : { ...r, refName3: e.target.value }
                    )
                  }
                />
              </label>
              <label className="kf-label block text-sm">
                Contact telephone
                <input
                  className="kf-input mt-1 w-full"
                  name={`refPhone${n}`}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={n === 1 ? refs.refPhone1 : n === 2 ? refs.refPhone2 : refs.refPhone3}
                  onChange={(e) =>
                    setRefs((r) =>
                      n === 1
                        ? { ...r, refPhone1: e.target.value }
                        : n === 2
                          ? { ...r, refPhone2: e.target.value }
                          : { ...r, refPhone3: e.target.value }
                    )
                  }
                />
              </label>
            </fieldset>
          );
        })}
      </section>

      <section className="kf-card space-y-3 p-4">
        <h2 className="text-base font-semibold text-[var(--kf-charcoal)]">Online presence</h2>
        <p className="text-sm text-[var(--kf-muted)]">Optional. Helps us understand your business.</p>
        {(
          [
            ["socialFacebook", "Facebook URL"],
            ["socialInstagram", "Instagram URL"],
            ["socialWebsite", "Website"],
            ["socialOther", "Other link"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="kf-label block text-sm">
            {label} <span className="font-normal text-[var(--kf-muted)]">(optional)</span>
            <input
              className="kf-input mt-1 w-full"
              name={key}
              type="url"
              inputMode="url"
              placeholder="https://"
              value={social[key]}
              onChange={(e) => setSocial((s) => ({ ...s, [key]: e.target.value }))}
            />
          </label>
        ))}
      </section>

      <section className="kf-card space-y-3 p-4">
        <h2 className="text-base font-semibold text-[var(--kf-charcoal)]">Supporting documents</h2>
        <p className="text-sm leading-relaxed text-[var(--kf-muted)]">
          Optional — CIPC registration, qualifications, certificates, or other relevant documents. Up to{" "}
          {KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS} files.
        </p>
        {supporting.map((slot, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <label className="kf-btn kf-btn-secondary inline-flex cursor-pointer text-xs">
              Replace
              <input
                type="file"
                className="sr-only"
                accept={accept}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleFilePick(file, "SUPPORTING", index);
                }}
              />
            </label>
            {slot.staged ? (
              <span className="text-sm text-[var(--kf-forest)]">{slot.staged.originalName}</span>
            ) : null}
            {slot.progress !== null ? (
              <span className="text-xs text-[var(--kf-muted)]">{slot.progress}%</span>
            ) : null}
            {slot.error ? <span className="text-xs text-red-700">{slot.error}</span> : null}
          </div>
        ))}
        {supporting.length < KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS ? (
          <button
            type="button"
            className="kf-btn kf-btn-secondary text-sm"
            onClick={() =>
              setSupporting((list) => [
                ...list,
                {
                  label: `Supporting ${list.length + 1}`,
                  kind: "SUPPORTING",
                  staged: null,
                  progress: null,
                  error: null,
                },
              ])
            }
          >
            Add supporting document
          </button>
        ) : null}
      </section>

      <p className="text-xs leading-relaxed text-[var(--kf-muted)]">
        Submitting does not guarantee approval. KasiVerified is a voluntary pilot programme. The badge
        means KasiFind completed verification checks — not a guarantee of workmanship or future conduct.
      </p>

      <button type="submit" className="kf-btn kf-btn-primary w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        Submit application
      </button>
    </form>
  );
}