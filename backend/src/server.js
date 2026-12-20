import "dotenv/config"
import express from "express"
import multer from "multer"
import DB from "./config/db.js"
import documentRoutes from "../src/routes/documentRoutes.js";
import chatRoutes from "../src/routes/chatRoutes.js";
import { withClerk } from "../src/middleware/clerkAuth.js";
import { preloadEmbeddingModel } from "./utils/embedding.js";
import logger from "./utils/logger.js";

const REQUIRED_ENV = [
    "MONGODB_URI",
    "HIVE_API_KEY",
    "CLERK_SECRET_KEY",
];

const missingEnv = REQUIRED_ENV.filter(
    (key) => !process.env[key]
);

if (missingEnv.length) {
    logger.error(
        `Missing required environment variables: ${missingEnv.join(", ")}`
    );
    process.exit(1);
}

const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(withClerk);
app.use("/api/chat", chatRoutes);
app.use("/api/documents", documentRoutes);
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Chat with My Document, API is running"
    })
})

// Unknown routes get a JSON 404 instead of Express's HTML page.
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

// Central error handler: upload (multer) errors and unexpected
// failures always respond with JSON, never stack traces.
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        const message =
            error.code === "LIMIT_FILE_SIZE"
                ? "File is too large"
                : "Invalid file upload";
        return res.status(400).json({ success: false, message });
    }

    logger.error("Unhandled error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});

const startServer = async () => {
    await DB();
    const server = app.listen(PORT, "0.0.0.0", () => {
        logger.info(`Server is running on port ${PORT}`);
    });

    // Warm up the embedding model in the background so the first
    // real request does not pay the model download/load cost.
    preloadEmbeddingModel()
        .then(() => logger.info("Embedding model ready"))
        .catch((error) =>
            logger.warn("Embedding model preload failed:", error.message)
        );

    const shutdown = (signal) => {
        logger.info(`${signal} received, shutting down...`);
        server.close(() => process.exit(0));
        setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer();
