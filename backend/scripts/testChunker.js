import { chunkText } from "../src/utils/chunker.js";

const text = `
Artificial intelligence is transforming many industries.
Machine learning allows computers to learn patterns from data.
Natural language processing helps computers understand human language.
Computer vision allows machines to understand images and videos.
Generative AI can create text, images, audio and code.
Retrieval augmented generation allows AI systems to use external knowledge.
Vector databases help retrieve information based on semantic similarity.
`;

const chunks = chunkText(text, 10, 3);

console.log("Total chunks:", chunks.length);

chunks.forEach((chunk) => {
  console.log("\nChunk:", chunk.chunkIndex);
  console.log(chunk.text);
});