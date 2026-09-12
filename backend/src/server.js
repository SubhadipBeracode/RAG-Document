import "dotenv/config"
import express from "express"
import DB from "./config/db.js"
import documentRoutes from "../src/routes/documentRoutes.js";
import chatRoutes from "../src/routes/chatRoutes.js";
import { withClerk } from "../src/middleware/clerkAuth.js";
const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(withClerk);
app.use("/api/chat", chatRoutes);
app.use("/api/documents", documentRoutes);
app.get("/", (req, res) => {
    res.json({
        sucess: true,
        message: "Chat with My Document, API is running"
    })
})
const startServer = async () => {
    await DB();
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

startServer();

