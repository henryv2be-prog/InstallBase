/** Visible height of the sticky site header (includes listing count row on home). */
export function measureKfHeaderStackPx(doc: Document = document): number {
  const header = doc.querySelector<HTMLElement>(".kf-header");
  if (header && header.offsetHeight > 0) return header.offsetHeight;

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