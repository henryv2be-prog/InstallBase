"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { parseListingServiceLines } from "@/lib/kasifind/listing-upsert-shared";

const MIN_DESCRIPTION_CHARS = 50;
const MIN_WORK_PHOTOS = 3;

type Tip = {
  id: string;
  message: string;
  step: number;
};

function computeTips(form: HTMLFormElement, workPhotoCount: number, hasProfilePhoto: boolean): Tip[] {
  const tips: Tip[] = [];
  const description = String(form.querySelector<HTMLTextAreaElement>('textarea[name="description"]')?.value ?? "").trim();
  const services = parseListingServiceLines(
    String(form.querySelector<HTMLTextAreaElement>('textarea[name="services"]')?.value ?? "")
  );

  if (workPhotoCount < MIN_WORK_PHOTOS) {
    tips.push({
      id: "photos",
      message: "Add photos of your work — listings with real photos get more enquiries.",
      step: 3,
    });
  }
  if (!hasProfilePhoto) {
    tips.push({
      id: "profile",
      message: "Add a logo or profile photo to make your listing look more professional.",
      step: 3,
    });
  }
  if (description.length < MIN_DESCRIPTION_CHARS) {
    tips.push({
      id: "about",
      message: "Tell customers a bit more about what you do and the areas you cover.",
      step: 0,
    });
  }
  if (services.length === 0) {
    tips.push({
      id: "services",
      message: "Add the services you offer so people can find you in search.",
      step: 2,
    });
  }
  return tips;
}

export function KfWizardPublishTips({
  formRef,
  workPhotoCount,
  hasProfilePhoto,
  onGoToStep,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  workPhotoCount: number;
  hasProfilePhoto: boolean;
  onGoToStep: (step: number) => void;
}) {
  const [tips, setTips] = useState<Tip[]>([]);

  const refresh = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    setTips(computeTips(form, workPhotoCount, hasProfilePhoto));
  }, [formRef, hasProfilePhoto, workPhotoCount]);

  useEffect(() => {
    refresh();
    const form = formRef.current;
    if (!form) return;
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    return () => {
      form.removeEventListener("input", refresh);
      form.removeEventListener("change", refresh);
    };
  }, [formRef, refresh]);

  useEffect(() => {
    refresh();
  }, [refresh, workPhotoCount, hasProfilePhoto]);

  if (tips.length === 0) return null;

  return (
    <ul className="kf-wizard-publish-tips" aria-label="Tips before you publish">
      {tips.map((tip) => (
        <li key={tip.id} className="kf-wizard-publish-tip">
          <p>{tip.message}</p>
          <button type="button" className="kf-wizard-publish-tip-action" onClick={() => onGoToStep(tip.step)}>
            Improve
          </button>
        </li>
      ))}
    </ul>
  );
}