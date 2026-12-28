import type { Difficulty } from "@/lib/rooms";

/**
 * The interviewer's prepared questions, the backbone of every interview. No AI
 * writes them: field questions are chosen by simple rules, and CV or job
 * description questions quote one line of the user's own text.
 */
export type Question = {
  text: string;
  /**
   * What the saved transcript shows instead, when the question quotes the CV or
   * job description. Those stay in this browser and are never uploaded.
   */
  savedText?: string;
};

export const CLOSING_QUESTION = "Do you have any questions for me?";

type Bank = Record<Difficulty, readonly string[]>;

const GENERAL: Bank = {
  Easy: [
    "What do you enjoy most about {field}?",
    "Tell me about something you have worked on in {field} that you are proud of.",
    "How do you keep learning in {field}?",
    "What does a good day of work look like to you?",
  ],
  Medium: [
    "Walk me through a piece of work in {field} from start to finish. What was your part?",
    "Tell me about a problem you met in {field}. What did you do, and what happened?",
    "How do you decide what to do first when everything seems urgent?",
    "What would you want to learn in your first three months here?",
  ],
  Hard: [
    "Tell me about a decision you made in {field} that turned out to be wrong. What did you change afterwards?",
    "Explain the hardest idea in {field} to me as if I had never heard of it.",
    "What do people often get wrong about {field}, and how would you convince them?",
    "You have half the time and half the budget you asked for. What do you cut, and why?",
  ],
};

/** Extra questions for the fields offered in setup, found by their own words. */
const BY_FIELD: readonly { words: RegExp; bank: Bank }[] = [
  {
    words: /fintech|payment|m-?pesa|mobile money/i,
    bank: {
      Easy: ["How would you explain a mobile money payment to someone who has never made one?"],
      Medium: ["A customer says they paid, but your system shows nothing. How do you find out what happened?"],
      Hard: ["The same payment confirmation arrives twice. How do you make sure the money is counted once?"],
    },
  },
  {
    words: /software|backend|computing|computer|developer|programm/i,
    bank: {
      Easy: ["Which tools or languages are you most comfortable with, and why?"],
      Medium: ["A feature you released is slow for some users. How do you find the cause?"],
      Hard: ["How would you design a service that keeps working when one of the systems it depends on is down?"],
    },
  },
  {
    words: /financ|account|audit|bank/i,
    bank: {
      Easy: ["How do you check your own figures before you share them?"],
      Medium: ["Two reports show different totals for the same month. What do you do?"],
      Hard: ["A senior colleague asks you to leave a cost out of a report. How do you handle it?"],
    },
  },
  {
    words: /partnership|business|market|sales/i,
    bank: {
      Easy: ["Tell me about a time you worked well with someone from outside your team."],
      Medium: ["How would you decide whether a new partnership is worth the effort?"],
      Hard: ["A partner has missed two deadlines, and you still need them. What do you say to them?"],
    },
  },
  {
    words: /leader|community|youth|social/i,
    bank: {
      Easy: ["Tell me about a group you have led or helped to run."],
      Medium: ["How do you keep people involved when they are volunteers?"],
      Hard: ["Tell me about a time your team disagreed with you. What did you do?"],
    },
  },
];

const APPLICATION = "Why should we hire you?";
const TEAMWORK: Record<Difficulty, string> = {
  Easy: "Tell me about a time you helped someone on your team.",
  Medium: "Tell me about a time you disagreed with someone at work or in class. How did it end?",
  Hard: "Tell me about a time you let someone down. What did you do about it?",
};

export function prepareQuestions({
  field,
  fieldPath,
  difficulty,
  greeting,
  cv,
  jobDescription,
}: {
  /** The short name said aloud, such as "Backend Engineering". */
  field: string;
  /** Every chosen level, used to pick the field questions. */
  fieldPath: string;
  difficulty: Difficulty;
  greeting: string;
  cv?: string | null;
  jobDescription?: string | null;
}): Question[] {
  const said = (text: string): Question => ({ text: text.replaceAll("{field}", field) });
  const specific = BY_FIELD.filter(({ words }) => words.test(fieldPath))
    .slice(0, 2)
    .flatMap(({ bank }) => bank[difficulty])
    .map(said);
  const [general1, general2, general3, general4] = GENERAL[difficulty].map(said);

  const [cv1, cv2] = quotableLines(cv).map((line) => ({
    text: `Your CV says: “${line}”. Tell me what you did yourself, and what came of it.`,
    savedText: "Asked about a line in your CV. The line itself stays in your browser.",
  }));
  const [job1, job2] = quotableLines(jobDescription).map((line) => ({
    text: `The job description says: “${line}”. What have you done that shows you can do this?`,
    savedText: "Asked about a line in the job description. The line itself stays in your browser.",
  }));

  return [
    said(
      `${greeting}, and welcome. Thank you for coming in today. To start, tell me about yourself and what drew you to {field}.`,
    ),
    cv1,
    general1,
    job1,
    ...specific,
    said(APPLICATION),
    general2,
    cv2,
    said(TEAMWORK[difficulty]),
    job2,
    general3,
    general4,
    said(CLOSING_QUESTION),
  ].filter((question): question is Question => Boolean(question));
}

const CONTACT = /@|https?:|www\.|\.com|\.ke\b|\+?\d[\d\s()-]{6,}|\bp\.?\s?o\.?\s+box\b/i;

/** Takes out emails, links, and phone numbers before text goes to the coaching service. */
export const withoutContacts = (text: string): string =>
  text.replace(/\S+@\S+|https?:\S+|www\.\S+|\+?(?:\d[\s()-]?){9,}/gi, " ");

/** Work described with a doing word makes a better question than a heading. */
const DOING =
  /\b(?:built|build|led|lead|manag|develop|design|creat|maintain|integrat|test|support|teach|taught|train|organi[sz]|analy[sz]|improv|deliver|work|write|wrote|research|coordinat|sell|sold|plan|run|ran|experience|responsible)\w*/i;

/**
 * Up to two lines worth asking about. Contact details are never picked, so
 * they never appear on screen.
 */
export function quotableLines(text: string | null | undefined): string[] {
  const lines = (text ?? "")
    .split(/\n|(?<=[.;])\s+/)
    .map((line) =>
      line
        .replace(/^[\s•·▪●\-–—*]+|^\d+[.)]\s+/g, "")
        .replace(/[\s.;,:]+$/, "")
        .replace(/[“”"]/g, "'")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((line) => {
      const words = line.split(" ").length;
      return words >= 4 && words <= 28 && line.length <= 180 && !CONTACT.test(line);
    });
  const doing = lines.filter((line) => DOING.test(line));
  return [...new Set(doing)].slice(0, 2);
}
