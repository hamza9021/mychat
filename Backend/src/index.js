import "dotenv/config";
import http from "http";
import connectDB from "./db/db.js";
import app from "./app.js";
import { initializeSocket } from "./socket/index.js";

// Create native HTTP server wrapping Express app
const server = http.createServer(app);

// Initialize Socket.io server
initializeSocket(server);

connectDB().then(() => {
    const PORT = process.env.PORT || 8080;
    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch((error) => {
    console.error("Database connection failed:", error);
});
