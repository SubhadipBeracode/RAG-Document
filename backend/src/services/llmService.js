import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.HIVE_API_KEY,
  baseURL: "https://api-cdn.thehive.ai/api/v3",
});

const generateAnswer = async (
  question,
  context,
  onToken,
  signal = null,
) => {
  const stream =
    await client.chat.completions.create({
      model: "zai-org/glm-5.3-flash",

      messages: [
        {
          role: "system",
          content:
            "You are a helpful document assistant. " +
            "Answer the user's question using the provided document context and conversation history. " +
            "Use the document context as the primary source of truth. " +
            "If the question is a follow-up question, use the conversation history to understand what the user means. " +
            "Do not say that information is unavailable unless the provided context genuinely does not contain enough information. " +
            "Keep simple answers concise. " +
            "For explanations, use short paragraphs or bullet points. " +
            "Do not unnecessarily repeat information.",
        },

        {
          role: "user",
          content: `Context:

${context}

Current Question:
${question}`,
        },
      ],

      stream: true,
    }, signal ? { signal } : undefined);

  let answer = "";

  for await (const chunk of stream) {
    const content =
      chunk.choices?.[0]?.delta?.content;

    if (content) {
      answer += content;

      if (onToken) {
        onToken(content);
      }
    }
  }

  return answer;
};

export default generateAnswer;