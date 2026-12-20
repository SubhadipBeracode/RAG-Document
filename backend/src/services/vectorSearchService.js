import mongoose from "mongoose";
import Chunk from "../models/Chunk.js";

/**
 * Search chunks similar to the query embedding.
 *
 * `userId` is mandatory and enforced by joining each chunk to its
 * parent Document and matching on the document's clerkUserId.
 * Without this, a request with no documentId would search across
 * every user's documents and leak their content as context/sources.
 */
const searchSimilarChunks = async (
  queryEmbedding,
  limit = 8,
  documentId = null,
  userId = null,
) => {
  if (!userId) {
    throw new Error("userId is required for vector search");
  }

  // When searching across all of the user's documents we over-fetch,
  // because the owner $match below runs after the vector stage and
  // may discard other users' (or orphaned) chunks.
  const fetchLimit = documentId ? limit : limit * 5;

  const vectorSearch = {
    index: "vector_index",
    path: "embedding",
    queryVector: queryEmbedding,
    numCandidates: Math.max(100, fetchLimit),
    limit: fetchLimit,
  };

  if (documentId) {
    vectorSearch.filter = {
      documentId: {
        $eq: new mongoose.Types.ObjectId(documentId),
      },
    };
  }

  const results = await Chunk.aggregate([
    {
      $vectorSearch: vectorSearch,
    },

    // Materialize the similarity score first, while the
    // vectorSearchScore meta field is directly available.
    {
      $project: {
        _id: 1,
        documentId: 1,
        text: 1,
        pageNumber: 1,
        chunkIndex: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },

    {
      $lookup: {
        from: "documents",
        localField: "documentId",
        foreignField: "_id",
        as: "document",
      },
    },

    {
      $unwind: {
        path: "$document",
        preserveNullAndEmptyArrays: true,
      },
    },

    // Ownership enforcement: keep only chunks whose parent document
    // belongs to the requesting user. This also drops orphaned
    // chunks whose document was deleted.
    {
      $match: {
        "document.clerkUserId": userId,
      },
    },

    { $limit: limit },

    {
      $project: {
        _id: 1,
        documentId: 1,
        text: 1,
        pageNumber: 1,
        chunkIndex: 1,
        score: 1,
        documentName: "$document.originalName",
      },
    },
  ]);

  return results;
};

export default searchSimilarChunks;
