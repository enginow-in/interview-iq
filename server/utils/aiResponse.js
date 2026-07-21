export const parseAiJson = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    const error = new Error("AI returned an empty response");
    error.statusCode = 502;
    throw error;
  }

  const cleaned = value.replace(/```(?:json)?/gi, "").trim();
  const candidates = [cleaned.indexOf("{"), cleaned.indexOf("[")].filter((index) => index >= 0);
  const start = candidates.length ? Math.min(...candidates) : -1;
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));

  if (start < 0 || end < start) {
    const error = new Error("AI returned an invalid JSON response");
    error.statusCode = 502;
    throw error;
  }

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    const error = new Error("AI returned malformed JSON");
    error.statusCode = 502;
    throw error;
  }
};

export const requireObject = (value) => {
  if (!value || Array.isArray(value) || typeof value !== "object") {
    const error = new Error("AI returned an unexpected response shape");
    error.statusCode = 502;
    throw error;
  }
  return value;
};
