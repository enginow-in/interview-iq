/**
 * Parsing and validation for the question list returned by the AI.
 *
 * The system prompt asks for exactly five bare questions, one per line, with no
 * numbering and no surrounding text. That is a request, not a guarantee, so
 * nothing here assumes the model complied.
 */

export const QUESTION_COUNT = 5;

const DIFFICULTIES = ["easy", "easy", "medium", "medium", "hard"];
const TIME_LIMITS = [60, 60, 90, 90, 120];

const DEFAULT_DIFFICULTY = "medium";
const DEFAULT_TIME_LIMIT = 90;

// Short enough to admit a terse question, long enough to exclude fragments
// such as "Technical Interview" or "Questions:".
const MIN_QUESTION_LENGTH = 20;

// Openers the model uses when it wraps its answer in conversation.
const PREAMBLE_PATTERN =
    /^(sure|certainly|of course|absolutely|okay|ok|here are|here's|here is|below are|below is|as requested|these are|the following|i've|i have|great)\b/i;

/**
 * Strip the decoration the model adds around a question so the stored text is
 * what the interviewer should actually read aloud.
 */
export const normalizeQuestionLine = (line) => {
    if (typeof line !== "string") {
        return "";
    }

    let text = line.trim();

    // Markdown emphasis and code ticks. Only paired markers are removed, so an
    // identifier inside a technical question ("what does user_id hold?")
    // survives intact.
    text = text.replace(/\*\*/g, "").replace(/__/g, "").replace(/`/g, "").trim();

    // Leading list markers, headings, numbering and "Q1:"-style labels. Applied
    // repeatedly because they combine, e.g. "- **Q1.** What is ...".
    let previous;
    do {
        previous = text;
        text = text
            .replace(/^[-–—•>#*_\s]+/, "")
            .replace(/^\(?\d+\s*[.):\]]\s*/, "")
            .replace(/^q(?:uestion)?\s*\d*\s*[:.)-]\s*/i, "")
            .trim();
    } while (text !== previous);

    // Trailing emphasis left over from an unpaired marker. Underscore is left
    // alone here so identifiers are not truncated.
    text = text.replace(/[*#\s]+$/, "");

    // Surrounding quotes the model sometimes adds.
    text = text.replace(/^["'“”‘’]+/, "").replace(/["'“”‘’]+$/, "").trim();

    return text.replace(/\s+/g, " ");
};

/**
 * Decide whether a normalized line is an interview question rather than the
 * conversational scaffolding around one.
 *
 * A trailing "?" is deliberately not required: plenty of real interview prompts
 * are imperative ("Walk me through how you would design ..."). Instead this
 * rejects the shapes preamble actually takes.
 */
export const isLikelyQuestion = (text) => {
    if (!text || text.length < MIN_QUESTION_LENGTH) {
        return false;
    }

    // Single tokens are never questions.
    if (!text.includes(" ")) {
        return false;
    }

    // "Sure! Here are 5 interview questions for a backend developer:"
    if (text.endsWith(":")) {
        return false;
    }

    if (PREAMBLE_PATTERN.test(text)) {
        return false;
    }

    return true;
};

/**
 * Turn a raw AI response into a validated list of questions.
 *
 * Returns at most QUESTION_COUNT questions; the caller is responsible for
 * treating a short list as a failure.
 */
export const parseQuestions = (aiResponse) => {
    if (typeof aiResponse !== "string") {
        return [];
    }

    const questions = [];
    const seen = new Set();

    for (const line of aiResponse.split("\n")) {
        const normalized = normalizeQuestionLine(line);

        if (!isLikelyQuestion(normalized)) {
            continue;
        }

        // The model occasionally repeats a question when it loses count.
        const key = normalized.toLowerCase();
        if (seen.has(key)) {
            continue;
        }

        seen.add(key);
        questions.push(normalized);

        if (questions.length === QUESTION_COUNT) {
            break;
        }
    }

    return questions;
};

/**
 * Attach difficulty and time limit to each question, falling back to defaults
 * rather than leaving either undefined if the list is ever longer than the
 * fixed progression.
 */
export const buildQuestionDocuments = (questions) =>
    questions.map((question, index) => ({
        question,
        difficulty: DIFFICULTIES[index] ?? DEFAULT_DIFFICULTY,
        timeLimit: TIME_LIMITS[index] ?? DEFAULT_TIME_LIMIT,
    }));
