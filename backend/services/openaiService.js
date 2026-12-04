
const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 30000,
  maxRetries: 2
});

const generateAIResponse = async (message) => {
  try {
    const response = await client.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful AI assistant. Reply in simple Hindi or English according to the user's language."
        },
        {
          role: "user",
          content: message
        }
      ]
    });

    const aiMessage = response.choices?.[0]?.message?.content;

    if (!aiMessage) {
      throw new Error("AI returned an empty response.");
    }

    return aiMessage;

  } catch (error) {
    console.error("Groq API Error:", error.message);

    if (error.name === "APIConnectionTimeoutError" || error.message.toLowerCase().includes("timeout")) {
      throw new Error("AI response timed out. Please try again.");
    }

    if (error.status === 429) {
      throw new Error("AI service is busy. Please try again later.");
    }

    if (error.status >= 500) {
      throw new Error("AI service is temporarily unavailable.");
    }

    throw new Error("Unable to generate AI response. Please try again.");
  }
};

module.exports = generateAIResponse;
