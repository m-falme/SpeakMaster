/**
 * Parts of the signed-off design that are visible now but not built yet. Every
 * message about them comes from here, so the wording is always the same.
 */
const LATER = {
  otherRooms: "The mic check and this practice room are",
  voicePreview: "Voice previews are",
  projects: "Saving and editing projects is",
  slides: "Slide upload and screen sharing are",
  pdfText: "Reading text from a PDF is",
  drills: "Daily Drills are",
  learningPath: "The Learning Path is",
  baseline: "The 5-Minute Baseline Assessment is",
  progress: "Progress is",
  profile: "Profile and settings are",
} as const;

export type LaterFeature = keyof typeof LATER;
export const LATER_FEATURES = Object.keys(LATER) as LaterFeature[];

export function notBuiltYet(feature: LaterFeature): string {
  return `${LATER[feature]} coming soon, but not available yet.`;
}
