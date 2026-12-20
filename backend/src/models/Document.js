import mongoose from "mongoose"
const Schema = new mongoose.Schema(

    {
        clerkUserId: {
            type: String,
            required: true,
        },

        filename: {
            type: String,
            required: true,
        },
        originalName: {
            type: String,
            required: true,
        },

        totalPages: {
            type: Number,
            default: 0,
        },

        status: {
            type: String,
            enum: ["uploaded", "processing", "processed", "failed"],
            default: "uploaded",
        },
    },
    {
        timestamps: true,
    }

);
Schema.index({ clerkUserId: 1, createdAt: -1 });

const document = mongoose.model("Document", Schema);
export default document;