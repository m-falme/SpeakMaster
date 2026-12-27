export const CAREER_STAGES = [
  {
    id: "student",
    name: "Student / Attachment",
    about: "Classes, attachments, final-year projects",
  },
  { id: "graduate", name: "Fresh Graduate", about: "First job search and graduate roles" },
  { id: "early-mid", name: "Early–Mid Career", about: "Interviews, reviews, promotions" },
  { id: "founder", name: "Founder / Executive", about: "Pitches, boards, stakeholders" },
] as const;

export const FIRST_ROOMS = [
  { id: "interviews", name: "Interviews" },
  { id: "panels", name: "Panels & Defences" },
  { id: "presentations", name: "Presentations" },
  { id: "boardroom", name: "Boardroom" },
] as const;

export type CareerStage = (typeof CAREER_STAGES)[number]["id"];
export type FirstRoom = (typeof FIRST_ROOMS)[number]["id"];

export const MAX_FIELD_LENGTH = 160;

export type OnboardingChoices = {
  field: string | null;
  stage: CareerStage | null;
  room: FirstRoom | null;
};

/** Cleans values from the browser. Anything unknown becomes "not chosen". */
export function cleanOnboarding(input: {
  field?: unknown;
  stage?: unknown;
  room?: unknown;
}): OnboardingChoices {
  const field = typeof input.field === "string" ? input.field.trim() : "";
  return {
    field: field.slice(0, MAX_FIELD_LENGTH) || null,
    stage: CAREER_STAGES.find(({ id }) => id === input.stage)?.id ?? null,
    room: FIRST_ROOMS.find(({ id }) => id === input.room)?.id ?? null,
  };
}
