const RECOMMENDED_WORK_PHOTOS = 4;

export function KfWizardPhotosProgress({
  workCount,
  hasProfile,
}: {
  workCount: number;
  hasProfile: boolean;
}) {
  const progressPct = Math.min(100, Math.round((workCount / RECOMMENDED_WORK_PHOTOS) * 100));

  return (
    <div className="kf-wizard-photos-progress" role="status" aria-live="polite">
      <div className="kf-wizard-photos-progress-row">
        <span
          className={
            hasProfile ? "kf-wizard-photos-progress-pill kf-wizard-photos-progress-pill--done" : "kf-wizard-photos-progress-pill"
          }
        >
          {hasProfile ? "Logo ✓" : "Logo needed"}
        </span>
        <span className="kf-wizard-photos-progress-count">
          Work photos: <strong>{workCount}</strong> / {RECOMMENDED_WORK_PHOTOS}+
        </span>
      </div>
      <div
        className="kf-wizard-photos-progress-bar"
        role="progressbar"
        aria-valuenow={workCount}
        aria-valuemin={0}
        aria-valuemax={RECOMMENDED_WORK_PHOTOS}
        aria-label={`Work photos added: ${workCount} of ${RECOMMENDED_WORK_PHOTOS} recommended`}
      >
        <span className="kf-wizard-photos-progress-bar-fill" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
}