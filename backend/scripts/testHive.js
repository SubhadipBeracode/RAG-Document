import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.HIVE_API_KEY,
  baseURL: "https://api-cdn.thehive.ai/api/v3",
});

const test = async () => {
  try {
    const stream = await client.chat.completions.create({
      model: "zai-org/glm-5.3-flash",

      messages: [
        {
          role: "user",
          content: "Explain RAG in one simple sentence.",
        },
      ],

      stream: true,
    });

    console.log("\nGLM response:\n");

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;

      if (content) {
        process.stdout.write(content);
      }
    }

    console.log("\n");
  } catch (error) {
    console.error("Hive API failed:", error.message);
  }
};

test();