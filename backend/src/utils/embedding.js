import { pipeline } from "@huggingface/transformers";

let extractorPromise = null;

const getExtractor = () => {
  // Cache the promise (not just the resolved pipeline) so concurrent
  // first calls share a single model load instead of loading twice.
  if (!extractorPromise) {
    extractorPromise = pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    ).catch((error) => {
      // Allow a later call to retry after a failed load.
      extractorPromise = null;
      throw error;
    });
  }

  return extractorPromise;
};

// Warm up the model at server startup so the first user request
// does not pay the download/load latency.
const preloadEmbeddingModel = async () => {
  await getExtractor();
};

const generateEmbedding = async (text) => {
  const model = await getExtractor();

  const output = await model(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
};

// Embed many texts in one batched pipeline call.
// Returns an array of embedding arrays, in the same order.
const generateEmbeddings = async (texts) => {
  if (!texts.length) return [];

  const model = await getExtractor();

  const output = await model(texts, {
    pooling: "mean",
    normalize: true,
  });

  const dims = output.dims[output.dims.length - 1];
  const embeddings = [];

  for (let i = 0; i < texts.length; i++) {
    embeddings.push(
      Array.from(output.data.slice(i * dims, (i + 1) * dims))
    );
  }

  return embeddings;
};

export default generateEmbedding;
export { generateEmbeddings, preloadEmbeddingModel };
