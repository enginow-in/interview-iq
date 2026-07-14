import axios from "axios";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const isTransientStatus = (status) => {
  // Retry only for transient/upstream-related failures.
  return [429, 500, 502, 503, 504].includes(status);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getTimeoutMs = () => {
  const v = Number(process.env.OPENROUTER_TIMEOUT_MS);
  if (Number.isFinite(v) && v > 0) return v;
  // Default: 60s
  return 60000;
};

const getMaxRetries = () => {
  const v = Number(process.env.OPENROUTER_MAX_RETRIES);
  if (Number.isFinite(v) && v >= 0) return v;
  // Default: 2 retries (3 total attempts)
  return 2;
};

const getBaseDelayMs = () => {
  const v = Number(process.env.OPENROUTER_RETRY_BASE_DELAY_MS);
  if (Number.isFinite(v) && v > 0) return v;
  // Default backoff base delay: 500ms
  return 500;
};

export const askAi = async (messages) => {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty.");
  }

  const timeoutMs = getTimeoutMs();
  const maxRetries = getMaxRetries();
  const baseDelayMs = getBaseDelayMs();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(
        OPENROUTER_URL,
        {
          model: "openai/gpt-4o-mini",
          messages,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
          timeout: timeoutMs,
        }
      );

      const content = response?.data?.choices?.[0]?.message?.content;

      if (!content || !content.trim()) {
        throw new Error("AI returned empty response.");
      }

      return content;
    } catch (error) {
      const status = error?.response?.status;
      const isTimeout = error?.code === "ECONNABORTED" || error?.message?.toLowerCase().includes("timeout");
      const shouldRetry =
        attempt < maxRetries && (isTimeout || isTransientStatus(status) || !status);

      console.error(
        "OpenRouter Error (attempt)",
        attempt + 1,
        ":",
        error?.response?.data || error?.message
      );

      // If timeout, do not retry forever. Only retry if attempt budget remains.
      if (!shouldRetry) {
        if (isTimeout) {
          const timeoutErr = new Error("OpenRouter request timed out.");
          timeoutErr.code = "OPENROUTER_TIMEOUT";
          throw timeoutErr;
        }

        const upstreamErr = new Error("OpenRouter upstream error.");
        upstreamErr.code = status ? `OPENROUTER_UPSTREAM_${status}` : "OPENROUTER_UPSTREAM";
        throw upstreamErr;
      }

      const backoffDelay = baseDelayMs * Math.pow(2, attempt);
      // Add a small jitter to avoid thundering herd.
      const jitter = Math.floor(Math.random() * 150);
      await sleep(backoffDelay + jitter);
    }
  }

  // Should be unreachable.
  throw new Error("OpenRouter API Error");
};
