const MAX_RESUME_CHARACTERS = 12000;

export const optimizeResumeText = (value) => {
  const seen = new Set();
  const lines = String(value || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1)
    .filter((line) => {
      const key = line.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const optimized = lines.join("\n");
  return optimized.length > MAX_RESUME_CHARACTERS
    ? `${optimized.slice(0, MAX_RESUME_CHARACTERS)}\n[Resume text truncated for analysis]`
    : optimized;
};
