/**
 * Helpers for handing user-controlled text to the LLM, and for trusting as
 * little as possible of what comes back.
 *
 * The candidate writes their own answers and uploads their own resume, so any
 * text derived from either is attacker-controlled. It has to reach the model as
 * clearly-marked data, and nothing the model says about scoring may be taken at
 * face value.
 */

const FENCE = "-----";

export const MAX_ANSWER_LENGTH = 4000;
export const MAX_QUESTION_LENGTH = 500;
export const MAX_RESUME_LENGTH = 8000;
export const MAX_FIELD_LENGTH = 500;
export const MAX_FEEDBACK_LENGTH = 300;

// Control characters, zero-width characters and line/paragraph separators.
// These are dropped because they can be used to forge a message boundary or to
// hide instructions inside text that looks harmless when rendered.
const isHiddenCharacter = (codePoint) => {
    const isControl = codePoint < 32 || (codePoint >= 127 && codePoint <= 159);
    const isZeroWidth = codePoint >= 8203 && codePoint <= 8207;
    const isSeparator = codePoint === 8232 || codePoint === 8233;
    const isByteOrderMark = codePoint === 65279;

    return isControl || isZeroWidth || isSeparator || isByteOrderMark;
};

/**
 * Flatten untrusted text into a single safe line.
 *
 * Hidden characters and line breaks become spaces so the text cannot fake a
 * message boundary, fence markers are stripped so it cannot close the block it
 * is placed in, and the result is capped so a long answer cannot outweigh the
 * instructions around it.
 */
export const sanitizeForPrompt = (value, maxLength) => {
    if (typeof value !== "string") {
        return "";
    }

    const withoutHiddenCharacters = Array.from(value)
        .map((character) =>
            isHiddenCharacter(character.codePointAt(0)) ? " " : character
        )
        .join("");

    const cleaned = withoutHiddenCharacters
        .replace(/-{3,}/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
};

/**
 * Wrap sanitized text in labelled markers so the model can tell where
 * untrusted content begins and ends.
 */
export const fenceUntrusted = (label, value) =>
    `${FENCE} BEGIN ${label} ${FENCE}\n${value}\n${FENCE} END ${label} ${FENCE}`;

/**
 * Coerce a model-supplied score into a whole number between 0 and 10.
 * Returns null for anything that is not a finite number, so the caller can
 * reject the evaluation instead of persisting nonsense.
 */
export const clampScore = (value) => {
    // Number(null), Number("") and Number(false) all coerce to 0, which would
    // silently persist a real-looking zero for a missing score. Only numbers
    // and numeric strings are accepted.
    const isNumeric =
        typeof value === "number" ||
        (typeof value === "string" && value.trim() !== "");

    if (!isNumeric) {
        return null;
    }

    const numeric = Number(value);

    if (!Number.isFinite(numeric)) {
        return null;
    }

    return Math.min(10, Math.max(0, Math.round(numeric)));
};
