/**
 * Safely parse a JSON object out of an LLM text response.
 *
 * LLMs frequently wrap JSON in markdown code fences (```json ... ```) or add
 * leading/trailing prose. Calling JSON.parse() directly on such output throws
 * a SyntaxError and crashes the request with a 500. This helper strips the
 * common wrappers, extracts the first balanced {...} block, and parses that.
 *
 * @param {string} raw - The raw string returned by the model.
 * @returns {object} The parsed JSON object.
 * @throws {Error} If no valid JSON object can be extracted.
 */
export const parseAiJson = (raw) => {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error("AI response is empty or not a string.");
  }

  let text = raw.trim();

  // Remove markdown code fences like ```json ... ``` or ``` ... ```
  text = text.replace(/```(?:json)?/gi, "```");
  const fenceMatch = text.match(/```([\s\S]*?)```/);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  // Fall back to extracting the first {...} block if there is surrounding prose.
  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Failed to parse AI response as JSON.");
  }
};
