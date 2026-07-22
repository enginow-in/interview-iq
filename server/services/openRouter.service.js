import axios from "axios"

export const askAi = async (messages) => {
    try {
        if (!process.env.OPENROUTER_API_KEY) {
            throw new Error("OPENROUTER_API_KEY is not configured");
        }
        if(!messages || !Array.isArray(messages) || messages.length === 0) {
            throw new Error("Messages array is empty.");
        }
        const response = await axios.post("https://openrouter.ai/api/v1/chat/completions",
            {
                model: "openai/gpt-4o-mini",
                messages: messages

            },
            {
            headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            },
            timeout: 30000,
        });

        const content = response?.data?.choices?.[0]?.message?.content;

        if (!content || !content.trim()) {
      throw new Error("AI returned empty response.");
    }

    return content
    } catch (error) {
            console.error("OpenRouter Error:", error.response?.data || error.message);
    const wrappedError = new Error(
      error.code === "ECONNABORTED" ? "AI request timed out" : "OpenRouter API Error"
    );
    wrappedError.statusCode = error.code === "ECONNABORTED" ? 504 : 502;
    throw wrappedError;

    }
}
