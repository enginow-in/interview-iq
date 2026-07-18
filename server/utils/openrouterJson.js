// Utilities to safely extract and validate JSON returned by OpenRouter/LLMs.

/**
 * Extract the first JSON object/array from a string.
 * Handles cases like:
 * - ```json { ... } ```
 * - leading/trailing text around JSON
 * - whitespace/newlines
 *
 * Returns the extracted JSON string (not parsed) or null.
 */
export function extractJsonFromText(text) {
  if (typeof text !== "string") return null;

  // Remove common markdown code fences to reduce noise.
  const cleaned = text
    .replace(/```\s*json\s*/gi, "```")
    .replace(/```/g, "")
    .trim();

  // Find the first JSON object or array start.
  const firstObjStart = cleaned.indexOf("{");
  const firstArrStart = cleaned.indexOf("[");

  let startIndex;
  let startChar;
  if (firstObjStart === -1 && firstArrStart === -1) return null;
  if (firstObjStart === -1) {
    startIndex = firstArrStart;
    startChar = "[";
  } else if (firstArrStart === -1) {
    startIndex = firstObjStart;
    startChar = "{";
  } else {
    // Choose earliest
    if (firstObjStart < firstArrStart) {
      startIndex = firstObjStart;
      startChar = "{";
    } else {
      startIndex = firstArrStart;
      startChar = "[";
    }
  }

  const closingChar = startChar === "{" ? "}" : "]";

  // Walk chars and track nesting to find the matching closing bracket.
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = startIndex; i < cleaned.length; i++) {
    const ch = cleaned[i];

    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === startChar) {
      depth++;
      continue;
    }

    if (ch === closingChar) {
      depth--;
      if (depth === 0) {
        return cleaned.slice(startIndex, i + 1);
      }
      continue;
    }
  }

  return null;
}

/**
 * Safely parse JSON from model output.
 * Returns parsed JSON value or null.
 */
export function safeJsonParseFromText(text) {
  const jsonStr = extractJsonFromText(text);
  if (!jsonStr) return null;

  try {
    return JSON.parse(jsonStr);
  } catch {
    // Try a very small fallback: sometimes LLMs return trailing commas.
    const noTrailingCommas = jsonStr.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(noTrailingCommas);
    } catch {
      return null;
    }
  }
}

function toFiniteNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number(value.trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function validateObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

export function validateResumeJson(parsed) {
  if (!validateObject(parsed)) {
    return { ok: false, error: "Parsed resume JSON is not an object" };
  }

  const { role, experience, projects, skills } = parsed;

  if (typeof role !== "string" || !role.trim()) {
    return { ok: false, error: "Missing/invalid field: role" };
  }
  if (typeof experience !== "string" || !experience.trim()) {
    return { ok: false, error: "Missing/invalid field: experience" };
  }
  if (!Array.isArray(projects) || !projects.every((p) => typeof p === "string")) {
    return { ok: false, error: "Missing/invalid field: projects" };
  }
  if (!Array.isArray(skills) || !skills.every((s) => typeof s === "string")) {
    return { ok: false, error: "Missing/invalid field: skills" };
  }

  return {
    ok: true,
    value: {
      role: role.trim(),
      experience: experience.trim(),
      projects,
      skills,
    },
  };
}

export function validateAnswerJson(parsed) {
  if (!validateObject(parsed)) {
    return { ok: false, error: "Parsed answer JSON is not an object" };
  }

  const {
    confidence,
    communication,
    correctness,
    finalScore,
    feedback,
  } = parsed;

  const confidenceN = toFiniteNumber(confidence);
  const communicationN = toFiniteNumber(communication);
  const correctnessN = toFiniteNumber(correctness);
  const finalScoreN = toFiniteNumber(finalScore);

  if (confidenceN === null) return { ok: false, error: "Missing/invalid field: confidence" };
  if (communicationN === null) return { ok: false, error: "Missing/invalid field: communication" };
  if (correctnessN === null) return { ok: false, error: "Missing/invalid field: correctness" };
  if (finalScoreN === null) return { ok: false, error: "Missing/invalid field: finalScore" };
  if (typeof feedback !== "string" || !feedback.trim()) {
    return { ok: false, error: "Missing/invalid field: feedback" };
  }

  // Clamp to typical bounds if present; avoids storing nonsense.
  const clamp01to10 = (n) => Math.max(0, Math.min(10, n));
  const clampScore0to10 = (n) => Math.max(0, Math.min(10, n));

  return {
    ok: true,
    value: {
      confidence: clamp01to10(confidenceN),
      communication: clamp01to10(communicationN),
      correctness: clamp01to10(correctnessN),
      finalScore: clampScore0to10(finalScoreN),
      feedback: feedback.trim(),
    },
  };
}

