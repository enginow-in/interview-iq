import axios from "axios"

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

const DEFAULT_MODEL = "openai/gpt-4o-mini"

// Ceiling on the prompt sent upstream. Every caller has a known, small input
// budget; this catches one that does not enforce its own, so an oversized
// request fails locally instead of being billed at the provider.
const MAX_PROMPT_CHARS = 40000

// Output cap for callers that do not specify one. Deliberately small: every
// prompt in this codebase asks for a short, structured answer.
const DEFAULT_MAX_TOKENS = 800

const resolveModel = (model) =>
    model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL

const promptLength = (messages) =>
    messages.reduce((total, message) => total + (message?.content?.length || 0), 0)

/**
 * Call the OpenRouter chat completions API.
 *
 * @param {Array<{role:string, content:string}>} messages
 * @param {object} [options]
 * @param {number} [options.maxTokens]   output ceiling for this call
 * @param {string} [options.model]       model override for this call
 * @param {number} [options.temperature]
 * @param {string} [options.label]       call site name, used in the usage log
 */
export const askAi = async (messages, options = {}) => {
    try {
        if(!messages || !Array.isArray(messages) || messages.length === 0) {
            throw new Error("Messages array is empty.");
        }

        const length = promptLength(messages)

        if (length > MAX_PROMPT_CHARS) {
            // Refused rather than sent: a prompt this size is past the model's
            // context window anyway, so paying for it buys nothing.
            throw new Error(
                `Prompt is too large (${length} characters, limit ${MAX_PROMPT_CHARS}).`
            );
        }

        const model = resolveModel(options.model)

        const response = await axios.post(OPENROUTER_URL,
            {
                model,
                messages: messages,
                // Without this the completion length is bounded only by what
                // the model chooses to emit. The prompts ask for brevity; this
                // is what enforces it when the model does not comply.
                max_tokens: options.maxTokens || DEFAULT_MAX_TOKENS,
                ...(options.temperature !== undefined
                    ? { temperature: options.temperature }
                    : {}),
            },
            {
            headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
        },});

        const usage = response?.data?.usage;

        if (usage) {
            // The only record of what a call actually costs. Without it there
            // is no basis for pricing an interview at 50 credits.
            console.log(
                `[openrouter] ${options.label || "call"} model=${model} ` +
                `prompt=${usage.prompt_tokens} completion=${usage.completion_tokens} total=${usage.total_tokens}`
            );
        }

        const content = response?.data?.choices?.[0]?.message?.content;

        if (!content || !content.trim()) {
      throw new Error("AI returned empty response.");
    }

    return content
    } catch (error) {
            console.error("OpenRouter Error:", error.response?.data || error.message);
    throw new Error("OpenRouter API Error");

    }
}
