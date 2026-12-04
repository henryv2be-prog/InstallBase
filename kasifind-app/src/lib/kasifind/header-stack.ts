/** Visible height of the sticky site header (includes listing count row when shown). */
export function measureKfHeaderStackPx(doc: Document = document): number {
  const header = doc.querySelector<HTMLElement>(".kf-header");
  if (header) {
    if (typeof header.getBoundingClientRect === "function") {
      const rectH = header.getBoundingClientRect().height;
      if (rectH > 0) return Math.round(rectH);
    }
    if (header.offsetHeight > 0) return header.offsetHeight;
  }

  const style = doc.documentElement.style;
  const custom =
    typeof style?.getPropertyValue === "function"
      ? style.getPropertyValue("--kf-header-stack-h").trim()
      : "";
  if (custom.endsWith("px")) {
    const n = parseFloat(custom);
    if (Number.isFinite(n) && n > 0) return n;
  }

  const root = doc.documentElement;
  const headerRem =
    parseFloat(getComputedStyle(root).getPropertyValue("--kf-header-stack-h")) ||
    parseFloat(getComputedStyle(root).getPropertyValue("--kf-header-h")) ||
    3.25;
  const fontPx = parseFloat(getComputedStyle(root).fontSize) || 16;
  return Math.round(headerRem * fontPx);
}

/** Keep CSS pin offset in sync with the live header (listing count row toggles on scroll). */
export function syncKfHeaderStackCssVar(doc: Document = document): number {
  const px = measureKfHeaderStackPx(doc);
  doc.documentElement.style.setProperty("--kf-header-stack-h", `${px}px`);
  return px;
}