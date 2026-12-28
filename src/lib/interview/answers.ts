/** Simple rules for the short answers that need no AI to understand. */

const START = /^(?:(?:um+|uh+|uhm|er|erm|hmm+|ah|okay|ok|well|sorry|so|please)\s+)+/;

function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(START, "");
}

const PASS =
  /^(?:(?:i|ill|i will|id like to|i would like to|i want to|can i|could i|may i|let me|lets|i think ill|im going to|i have to) )?pass(?: (?:on )?(?:this|that|it)(?: (?:one|question))?)?(?: (?:please|thanks|thank you|for now))*$/;

/** True when the whole answer, or its last sentence, is "pass". */
export function isPass(answer: string): boolean {
  const last = answer
    .split(/[.!?]+/)
    .map(plain)
    .filter(Boolean)
    .at(-1);
  return PASS.test(plain(answer)) || (last !== undefined && PASS.test(last));
}

const NOTHING =
  /^(?:no|nope|none|nothing|not really|not at the moment|not right now|not for now|not today|i dont|i do not|i have no|i have none|thats all|that is all)\b/;
const ASKS =
  /\?|\b(?:but|what|whats|how|when|why|who|where|which|can|could|do you|does|is there|are there|will|would|tell me)\b/i;

/** True for "No, thank you", and false for "No, but how big is the team?". */
export function hasNoQuestion(answer: string): boolean {
  return NOTHING.test(plain(answer)) && !ASKS.test(answer);
}
