import mongoose from "mongoose";

const chunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    // Owner of the parent document. Set for all new uploads and used
    // as an index/filter aid; ownership is always enforced via the
    // parent Document in vector search, so legacy chunks without
    // this field are still handled correctly.
    clerkUserId: {
      type: String,
      default: null,
    },

    text: {
      type: String,
      required: true,
    },

    pageNumber: {
      type: Number,
      default: null,
    },

    chunkIndex: {
      type: Number,
      required: true,
    },

    embedding: {
      type: [Number],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

chunkSchema.index({ documentId: 1 });
chunkSchema.index({ clerkUserId: 1, documentId: 1 });

const Chunk = mongoose.model("Chunk", chunkSchema);

export default Chunk;