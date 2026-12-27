/** Room content, taken from the signed-off Step 2 screens. */

export type Tone = "friendly" | "neutral" | "tough";

export type Person = {
  id: string;
  name: string;
  role: string;
  tag: string;
  tone: Tone;
  about: string;
};

/** Portraits are filed by first name: "grace-achieng" is grace.jpg. */
export function portraitOf({ id }: Person): string {
  return `/people/${id.split("-")[0]}.jpg`;
}

export type TimeLimit = {
  min: number;
  initial: number;
  max: number;
  /** The label under the middle of the slider. */
  middle: string;
};

export type Difficulty = "Easy" | "Medium" | "Hard";
export const DIFFICULTIES: readonly Difficulty[] = ["Easy", "Medium", "Hard"];

export const INTERVIEWERS: readonly Person[] = [
  {
    id: "wanjiku-mwangi",
    name: "Wanjiku Mwangi",
    role: "Talent Lead",
    tag: "Friendly",
    tone: "friendly",
    about: "Warm and encouraging. Puts you at ease and guides you when you stall.",
  },
  {
    id: "david-otieno",
    name: "David Otieno",
    role: "Engineering Manager",
    tag: "Neutral",
    tone: "neutral",
    about: "Sharp and direct. Brisk, professional questions with little small talk.",
  },
  {
    id: "amina-hassan",
    name: "Amina Hassan",
    role: "Technical Recruiter",
    tag: "Neutral",
    tone: "neutral",
    about: "Calm and analytical. Listens closely and asks for precise detail.",
  },
  {
    id: "brian-kiptoo",
    name: "Brian Kiptoo",
    role: "Hiring Manager",
    tag: "Tricky / Tough",
    tone: "tough",
    about: "Pushes back on weak claims, asks curveballs, and uses silence.",
  },
];

export const INTERVIEW_TIME: TimeLimit = {
  min: 5,
  initial: 15,
  max: 30,
  middle: "15 min default",
};

export type PanelFormat = "hackathon" | "job" | "thesis" | "scholarship" | "custom";

export type Panel = {
  name: string;
  /** The shorter name used in the "Ready to check" bar. */
  summaryName: string;
  intro: string;
  chooseTitle: string;
  chooseHint: string;
  /** Plural noun for the people across the table. */
  people: string;
  members: readonly Person[];
  chairId: string;
  minMembers: number;
  maxMembers: number;
  surpriseAbout: string;
  time: TimeLimit;
  difficulty: Difficulty;
  difficultyNote?: string;
};

export const PANELS: Record<PanelFormat, Panel> = {
  hackathon: {
    name: "Hackathon Judging Panel",
    summaryName: "Hackathon Judging Panel",
    intro:
      "Pick your judges, choose your saved project, and set slides and time. Next: a quick local mic & camera check.",
    chooseTitle: "Choose Your Judges (Select 3–4)",
    chooseHint: "Personalities separate from difficulty · One judge is the panel chair",
    people: "Judges",
    chairId: "njeri-kamau",
    minMembers: 3,
    maxMembers: 4,
    members: [
      {
        id: "njeri-kamau",
        name: "Njeri Kamau",
        role: "Product Judge · Chair",
        tag: "Curious",
        tone: "friendly",
        about: "Opens the session, explains the pitch format, asks what the product does.",
      },
      {
        id: "samuel-karanja",
        name: "Samuel Karanja",
        role: "Technical Judge",
        tag: "Strict / Technical",
        tone: "tough",
        about: "Probes architecture, data flow and what happens when things fail.",
      },
      {
        id: "faith-chebet",
        name: "Faith Chebet",
        role: "Business Judge",
        tag: "Sceptical",
        tone: "tough",
        about: "Questions the users, the value and whether it could really work.",
      },
      {
        id: "brian-kiptoo",
        name: "Brian Kiptoo",
        role: "Investor Judge",
        tag: "Tough",
        tone: "tough",
        about: "Pushes on traction and asks unexpected follow-ups.",
      },
    ],
    surpriseAbout: "A balanced set of 3–4 judges is chosen for you.",
    time: { min: 3, initial: 5, max: 10, middle: "5 min default" },
    difficulty: "Medium",
    difficultyNote:
      "Controls how hard the questions are, independent of each judge’s personality.",
  },
  job: {
    name: "Job Interview Panel",
    summaryName: "Job Interview Panel",
    intro:
      "Choose 2–3 interviewers who will take turns questioning you, and add your CV or job description if you like.",
    chooseTitle: "Choose Your Interviewers (Select 2–3)",
    chooseHint: "Personalities separate from difficulty · One interviewer chairs the panel",
    people: "Interviewers",
    chairId: "esther-njoki",
    minMembers: 2,
    maxMembers: 3,
    members: [
      {
        id: "esther-njoki",
        name: "Esther Njoki",
        role: "HR Manager · Chair",
        tag: "Friendly",
        tone: "friendly",
        about: "Opens the panel, explains the format, asks behavioural questions.",
      },
      {
        id: "kevin-otieno",
        name: "Kevin Otieno",
        role: "Technical Lead",
        tag: "Sharp & Direct",
        tone: "tough",
        about: "Asks role-specific technical questions and follow-ups.",
      },
      {
        id: "halima-abdi",
        name: "Halima Abdi",
        role: "Hiring Manager",
        tag: "Calm & Analytical",
        tone: "neutral",
        about: "Listens closely and asks about decisions and trade-offs.",
      },
    ],
    surpriseAbout: "A balanced panel of 2–3 interviewers is chosen for you.",
    time: { min: 5, initial: 15, max: 30, middle: "15 min default" },
    difficulty: "Medium",
  },
  thesis: {
    name: "Project / Thesis Defence",
    summaryName: "Project / Thesis Defence",
    intro:
      "Choose your academic examiners, add a short project summary, and decide whether to defend with slides.",
    chooseTitle: "Choose Your Examiners",
    chooseHint: "Personalities separate from difficulty · One examiner chairs the defence",
    people: "Examiners",
    chairId: "grace-achieng",
    minMembers: 3,
    maxMembers: 3,
    members: [
      {
        id: "grace-achieng",
        name: "Prof. Grace Achieng",
        role: "Lead Examiner · Chair",
        tag: "Formal & Thorough",
        tone: "neutral",
        about:
          "Opens the defence, explains the format, asks about the problem and contribution.",
      },
      {
        id: "peter-mwangi",
        name: "Dr. Peter Mwangi",
        role: "Methodology Examiner",
        tag: "Strict / Analytical",
        tone: "tough",
        about: "Probes research design, data and validity of results.",
      },
      {
        id: "leah-wambui",
        name: "Dr. Leah Wambui",
        role: "Technical Examiner",
        tag: "Curious",
        tone: "friendly",
        about: "Asks how the system was implemented and where it falls short.",
      },
    ],
    surpriseAbout: "A balanced academic panel is chosen for you.",
    time: { min: 5, initial: 15, max: 30, middle: "15 min default" },
    difficulty: "Hard",
    difficultyNote: "A friendly examiner can still ask hard questions.",
  },
  scholarship: {
    name: "Scholarship / Fellowship Panel",
    summaryName: "Scholarship Panel",
    intro:
      "Choose the selection committee and tell SpeakMaster which scholarship you are preparing for.",
    chooseTitle: "Choose Your Committee (Select 2–3)",
    chooseHint: "Personalities separate from difficulty · One member chairs the committee",
    people: "Committee Members",
    chairId: "james-mutua",
    minMembers: 2,
    maxMembers: 3,
    members: [
      {
        id: "james-mutua",
        name: "James Mutua",
        role: "Committee Chair",
        tag: "Warm & Formal",
        tone: "friendly",
        about: "Opens the interview, explains the format, asks about your story.",
      },
      {
        id: "asha-mohamed",
        name: "Asha Mohamed",
        role: "Leadership Reviewer",
        tag: "Curious",
        tone: "friendly",
        about: "Asks about teams you led and challenges you handled.",
      },
      {
        id: "caroline-wanjiru",
        name: "Caroline Wanjiru",
        role: "Impact Reviewer",
        tag: "Sceptical",
        tone: "tough",
        about: "Asks for evidence of impact and how you would use the award.",
      },
    ],
    surpriseAbout: "A balanced committee of 2–3 members is chosen for you.",
    time: { min: 5, initial: 10, max: 20, middle: "10 min default" },
    difficulty: "Medium",
  },
  custom: {
    name: "Other / Custom Panel",
    summaryName: "Custom Panel",
    intro:
      "Describe the panel you want to practise, choose how many panellists, and pick who sits across from you.",
    chooseTitle: "Choose Your Panellists",
    chooseHint: "Personalities separate from difficulty · One panellist chairs the panel",
    people: "Panellists",
    chairId: "daniel-kiprop",
    minMembers: 2,
    maxMembers: 4,
    members: [
      {
        id: "daniel-kiprop",
        name: "Daniel Kiprop",
        role: "Programme Lead · Chair",
        tag: "Neutral & Direct",
        tone: "neutral",
        about: "Opens the session, explains the format, keeps the panel on time.",
      },
      {
        id: "miriam-atieno",
        name: "Miriam Atieno",
        role: "Finance Reviewer",
        tag: "Strict / Analytical",
        tone: "tough",
        about: "Asks about budgets, costs and value for money.",
      },
      {
        id: "yusuf-hassan",
        name: "Yusuf Hassan",
        role: "Community Reviewer",
        tag: "Curious",
        tone: "friendly",
        about: "Asks who benefits and how the work will last.",
      },
    ],
    surpriseAbout: "A balanced panel is chosen for you.",
    time: { min: 5, initial: 10, max: 30, middle: "10 min" },
    difficulty: "Medium",
  },
};

/**
 * The custom panel seats up to four, but only three people are named so far.
 * The fourth is chosen in slice 6, so the seat is shown without a made-up name.
 */
export const FOURTH_PANELLIST: Person = {
  id: "fourth-panellist",
  name: "Fourth Panellist",
  role: "Not named yet",
  tag: "Slice 6",
  tone: "neutral",
  about: "This seat is kept for a fourth person, who is added in slice 6.",
};

export const CUSTOM_PANEL_KINDS = [
  "Grant committee",
  "Tender defence",
  "Review panel",
  "Startup pitch panel",
] as const;

export const COMMITTEE_AREAS = [
  { name: "Merit", about: "Academic record and achievements" },
  { name: "Goals", about: "Study plans and future ambitions" },
  { name: "Leadership", about: "Leading others and taking initiative" },
  { name: "Impact", about: "Community contribution and giving back" },
] as const;

export type PresentationKind = "online" | "in-person" | "public-speaking";

export type Presentation = {
  crumb: string;
  summaryName: string;
  slidesOn: string;
  slidesOff: string;
  audience: string;
  camera: string;
  slidesByDefault: boolean;
};

export const PRESENTATIONS: Record<PresentationKind, Presentation> = {
  online: {
    crumb: "Presentation Room · Online",
    summaryName: "Presentation Room · Online",
    slidesOn: "Shared on screen beside the listener gallery",
    slidesOff: "Talk to the video-call gallery without slides",
    audience: "A video-call audience of 12 unnamed listeners with a balanced mix.",
    camera: "Face in frame, looking at the camera, posture · relaxed hand tracking",
    slidesByDefault: true,
  },
  "in-person": {
    crumb: "Presentation Room · In-Person",
    summaryName: "Presentation Room · In-Person",
    slidesOn: "Shown on the side projection screen",
    slidesOff: "Present to the room without slides",
    audience: "A seminar-room audience of 12 unnamed attendees with a balanced mix.",
    camera: "Posture, facing the room, gestures · fuller hand tracking",
    slidesByDefault: true,
  },
  "public-speaking": {
    crumb: "Public Speaking",
    summaryName: "Public Speaking",
    slidesOn: "Shown on a screen behind or beside you",
    slidesOff: "A speech without slides, just you and the hall",
    audience: "A hall audience of unnamed listeners with a balanced mix.",
    camera: "Posture, facing the hall, gestures · fuller hand tracking",
    slidesByDefault: false,
  },
};

export const PRESENTATION_TIME: TimeLimit = {
  min: 1,
  initial: 5,
  max: 20,
  middle: "5 min default",
};

export const AUDIENCE_MIX = [
  { count: 4, name: "Attentive", about: "Follows closely and nods along." },
  { count: 3, name: "Curious", about: "Leans in when you explain clearly." },
  { count: 2, name: "Strict", about: "Expects structure and steady pace." },
  { count: 3, name: "Easily bored", about: "Drifts, checks a phone if you drag." },
] as const;

export type BoardRole = "chair" | "member" | "presenter";

export const BOARD_ROLES: Record<
  BoardRole,
  { name: string; intro: string; bannerTitle: string; banner: string }
> = {
  chair: {
    name: "Chair",
    intro:
      "You lead the meeting from your seat: open agenda items, manage turns, and summarise decisions. Next: a quick local mic & camera check.",
    bannerTitle: "You are the Chair.",
    banner:
      "The directors look to you to open each item. You still speak and answer questions.",
  },
  member: {
    name: "Board Member",
    intro:
      "You join as a contributing director: speak at the right moment, build on others, and disagree politely. Next: a quick local mic & camera check.",
    bannerTitle: "You are a Board Member (Contributor).",
    banner:
      "James Kariuki chairs this meeting. You contribute without chairing, and you still speak.",
  },
  presenter: {
    name: "Presenter",
    intro:
      "You present a proposal to the board and defend it while directors challenge assumptions. Next: a quick local mic & camera check.",
    bannerTitle: "You are the Presenter.",
    banner:
      "Proposal slides are optional. Directors will question the budget, the risk, and what is missing.",
  },
};

/** The three role cards, also used by the Beginner Briefing. */
export const BOARD_ROLE_CARDS: readonly {
  role: BoardRole;
  verb: string;
  title: string;
  aside?: string;
  about: string;
  time: string;
  action: string;
}[] = [
  {
    role: "chair",
    verb: "Lead",
    title: "Chair",
    about:
      "Lead the meeting, open agenda items, manage turns, keep discussions on time, and summarise decisions.",
    time: "15 min default · 30 min max · You speak, and you answer the directors",
    action: "Take the Chair",
  },
  {
    role: "member",
    verb: "Contribute",
    title: "Board Member",
    aside: "(Contributor)",
    about:
      "Listen actively, ask sharp clarifying questions, challenge assumptions constructively, and vote or weigh in.",
    time: "15 min default · 30 min max · Speak at the right moment, without interrupting",
    action: "Join as Member",
  },
  {
    role: "presenter",
    verb: "Propose",
    title: "Presenter",
    about:
      "Present a business proposal or quarterly update to directors (optional slides) and defend it under executive Q&A.",
    time: "15 min default · 30 min max · Optional proposal slides",
    action: "Present to the Board",
  },
];

/** James Kariuki chairs the meeting unless the user is the Chair. */
export const BOARD_CHAIR_ID = "james-kariuki";

export const DIRECTORS: readonly Person[] = [
  {
    id: "wanjiku-mwangi",
    name: "Wanjiku Mwangi",
    role: "Independent Director",
    tag: "Warm & Encouraging",
    tone: "friendly",
    about: "Invites a quieter view and helps a point land without softening the substance.",
  },
  {
    id: "david-otieno",
    name: "David Otieno",
    role: "Finance Director",
    tag: "Sharp & Direct",
    tone: "tough",
    about: "Pushes on cost, timing, and what would derail the decision.",
  },
  {
    id: "amina-yusuf",
    name: "Amina Yusuf",
    role: "Risk & Compliance",
    tag: "Calm & Analytical",
    tone: "neutral",
    about: "Asks what the board is missing and wants the reasoning made explicit.",
  },
  {
    id: BOARD_CHAIR_ID,
    name: "James Kariuki",
    role: "Board Director",
    tag: "Measured & Formal",
    tone: "neutral",
    about: "Keeps to the agenda and asks for a clear decision before the item closes.",
  },
];

export const BOARD_TIME: TimeLimit = {
  min: 5,
  initial: 15,
  max: 30,
  middle: "15 min default",
};

/** The practice meeting shown on the signed-off boardroom setups. */
export const BOARD_SCENARIO = {
  path: ["Business", "Public Partnerships", "Youth Skills"],
  summary: "Youth skills partnership",
  topic:
    "Nairobi County youth skills partnership — approve the 2027 budget and the delivery plan.",
  agenda: [
    { kind: "Noting", text: "Minutes of the last board meeting" },
    { kind: "Decision", text: "Approve the 2027 youth skills partnership budget" },
    { kind: "Discussion", text: "Delivery risks with the county training centres" },
  ],
} as const;

export function initials(name: string): string {
  const words = name
    .replace(/^(Prof|Dr)\.\s+/, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}
