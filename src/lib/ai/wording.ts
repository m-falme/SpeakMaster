/**
 * SpeakMaster describes what was measured or said. It never says what someone
 * felt, so AI text that does is thrown away rather than shown.
 */
const EMOTION =
  "nervous(?:ly|ness)?|anxious(?:ly)?|anxiety|confiden(?:t|tly|ce)|composed|composure|calm(?:ly|er|ness)?|steadier|relaxed|stressed|distracted|afraid|scared|worried|timid|shy|hesitant|insecure|uncomfortable|enthusiastic(?:ally)?|enthusiasm|passionate|frustrated|bored|excited|panicked|unsure";

const ANY_EMOTION = new RegExp(`\\b(?:${EMOTION})\\b`, "i");
const ABOUT_YOU = new RegExp(`\\byou(?:['’]re|r)?\\s+(?:\\w+\\s+){0,3}(?:${EMOTION})\\b`, "i");

/** For coaching, where no emotion word belongs at all. */
export const hasEmotionWord = (text: string): boolean => ANY_EMOTION.test(text);

/** For a spoken line, where only calling the user something is a problem. */
export const labelsTheUser = (text: string): boolean => ABOUT_YOU.test(text);
