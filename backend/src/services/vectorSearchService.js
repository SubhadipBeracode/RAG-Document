import mongoose from "mongoose";
import Chunk from "../models/Chunk.js";

const searchSimilarChunks = async (
  queryEmbedding,
  limit = 8,
  documentId = null,
) => {
  const vectorSearch = {
    index: "vector_index",
    path: "embedding",
    queryVector: queryEmbedding,
    numCandidates: 100,
    limit,
  };

  if (documentId) {
    vectorSearch.filter = {
      documentId: {
        $eq: new mongoose.Types.ObjectId(documentId),
      },
    };
  }

  // console.log("\n========== VECTOR SEARCH ==========");
  // console.log("Document ID:", documentId);
  // console.log(
  //   "Query embedding dimensions:",
  //   queryEmbedding.length,
  // );
  // console.log(
  //   "Filter:",
  //   JSON.stringify(vectorSearch.filter),
  // );

  const results = await Chunk.aggregate([
    {
      $vectorSearch: vectorSearch,
    },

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

  // console.log("Results found:", results.length);

  // if (results.length > 0) {
  //   console.log(
  //     "Top result score:",
  //     results[0].score,
  //   );

  //   console.log(
  //     "Top result documentId:",
  //     results[0].documentId,
  //   );

  //   console.log(
  //     "Top result text:",
  //     results[0].text?.slice(0, 150),
  //   );
  // }

  // console.log("==================================\n");

  return results;
};

export default searchSimilarChunks;