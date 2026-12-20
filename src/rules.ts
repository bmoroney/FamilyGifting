// The exchange's house rules, shown after each spin.
export const SPEND_LIMIT = '$35';
export const IDEAS_REQUIRED = 3;

/** A wish list is done once all of its ideas are filled in. */
export const isListDone = (ideas: string[]) => ideas.filter(i => i.trim()).length >= IDEAS_REQUIRED;
