import "dotenv/config";
import connectDB from "../src/config/db.js";
import generateEmbedding from "../src/utils/embedding.js";
import searchSimilarChunks from "../src/services/vectorSearchService.js";

const test = async () => {
  try {
    await connectDB();

    const question =
      "What are the main causes of natural disasters?";

    const queryEmbedding = await generateEmbedding(question);

    // Vector search is owner-scoped: pass the Clerk user id whose
    // documents should be searched (TEST_CLERK_USER_ID in .env).
    const results = await searchSimilarChunks(
      queryEmbedding,
      5,
      null,
      process.env.TEST_CLERK_USER_ID
    );

    console.log("\nQuestion:");
    console.log(question);

    console.log("\nRelevant chunks:");

    results.forEach((result, index) => {
      console.log(`\n--- Result ${index + 1} ---`);
      console.log("Chunk:", result.chunkIndex);
      console.log("Score:", result.score);
      console.log("Text:", result.text.slice(0, 500));
    });
  } catch (error) {
    console.error("Vector search failed:", error);
  } finally {
    process.exit(0);
  }
};

test();