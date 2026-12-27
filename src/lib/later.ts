/**
 * Parts of the signed-off design that are visible now but built in a later
 * slice. Every "not built yet" message comes from here, so the slice named on
 * screen is always the same one.
 */
export const LATER = {
  interviewRoom: { what: "The mic check and the interview room are", slice: 3 },
  otherRooms: { what: "The mic check and this practice room are", slice: 6 },
  voicePreview: { what: "Voice previews are", slice: 5 },
  projects: { what: "Saving and editing projects is", slice: 6 },
  slides: { what: "Slide upload and screen sharing are", slice: 7 },
  pdfText: { what: "Reading text from a PDF is", slice: 7 },
  drills: { what: "Daily Drills are", slice: 8 },
  learningPath: { what: "The Learning Path is", slice: 8 },
  baseline: { what: "The 5-Minute Baseline Assessment is", slice: 8 },
  progress: { what: "Progress is", slice: 8 },
  profile: { what: "Profile and settings are", slice: 8 },
} as const satisfies Record<string, { what: string; slice: number }>;

export type LaterFeature = keyof typeof LATER;

export function notBuiltYet(feature: LaterFeature): string {
  const { what, slice } = LATER[feature];
  return `${what} not built yet (slice ${slice}).`;
}
