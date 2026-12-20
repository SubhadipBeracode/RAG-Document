import generateEmbedding from "../utils/embedding.js";
import searchSimilarChunks from "./vectorSearchService.js";
import generateAnswer from "./llmService.js";

// Chunks scoring below this cosine similarity are treated as
// irrelevant and never reach the LLM. Tune with VECTOR_MIN_SCORE.
const MIN_VECTOR_SCORE =
  Number(process.env.VECTOR_MIN_SCORE) || 0.25;

const generateRAGAnswer = async (
  question,
  conversationHistory = [],
  documentId = null,
  userId = null,
  onToken = null,
  signal = null,
) => {
  const queryEmbedding =
    await generateEmbedding(question);

  const foundChunks =
    await searchSimilarChunks(
      queryEmbedding,
      8,
      documentId,
      userId,
    );

  const relevantChunks = foundChunks.filter(
    (chunk) =>
      chunk.score === undefined ||
      chunk.score === null ||
      chunk.score >= MIN_VECTOR_SCORE
  );

  if (!relevantChunks.length) {
    return {
      answer:
        "I couldn't find relevant information in the selected document.",
      sources: [],
    };
  }

  const context = relevantChunks
    .map(
      (chunk, index) =>
        `[Source ${index + 1}]
Document: ${chunk.documentName || "Unknown"}
Page: ${chunk.pageNumber || "Unknown"}

${chunk.text}`,
    )
    .join("\n\n");

  const recentHistory =
    conversationHistory.slice(-6);

  const history = recentHistory
    .map(
      (message) =>
        `${message.role}: ${message.content}`,
    )
    .join("\n");

  const fullContext = `
${
  history
    ? `Conversation History:
${history}

`
    : ""
}Document Context:
${context}
`;

  const answer = await generateAnswer(
    question,
    fullContext,
    onToken,
    signal,
  );

  const sources = relevantChunks.map(
    (chunk) => ({
      chunkId: chunk._id,
      documentId: chunk.documentId,
      documentName: chunk.documentName,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      score: chunk.score,
    }),
  );

  return {
    answer,
    sources,
  };
};

export default generateRAGAnswer;