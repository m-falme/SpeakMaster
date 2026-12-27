/** Joins the parts of the "Ready to check" line, skipping any that are empty. */
export function summaryLine(parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" · ");
}

export const cameraSummary = (camera: boolean) => (camera ? "Camera On" : "Audio Only");

/** Panels name slides only when they are used, as "Slides + Camera On". */
export function slidesAndCamera(slides: boolean, camera: boolean): string {
  return (slides ? "Slides + " : "") + cameraSummary(camera);
}
