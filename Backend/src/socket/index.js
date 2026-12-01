import { Server } from "socket.io";
import { socketAuthMiddleware } from "./socketAuth.middleware.js";
import { addUserSocket, removeUserSocket, getOnlineUserIds } from "./socketStore.js";
import { registerChatEvents } from "./events/chat.events.js";

let io = null;

/**
 * Initializes Socket.io attached to the HTTP server
 * @param {import("http").Server} httpServer 
 * @returns {import("socket.io").Server}
 */
export const initializeSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL || "http://localhost:5173",
            credentials: true,
            methods: ["GET", "POST"],
        },
    });

    // 1. Authentication Middleware - Runs on handshake before connection
    io.use(socketAuthMiddleware);

    // 2. Connection Handler
    io.on("connection", (socket) => {
        const user = socket.user;
        const userId = user._id.toString();

        console.log(`🔌 [Socket Connected] ${user.username} (ID: ${userId}) - Socket: ${socket.id}`);

        // Track user socket in memory
        addUserSocket(userId, socket.id);

        // Broadcast updated online users list to everyone
        io.emit("get_online_users", getOnlineUserIds());

        // Register modular event listeners
        registerChatEvents(io, socket);

        // Disconnect handler
        socket.on("disconnect", (reason) => {
            console.log(`🔌 [Socket Disconnected] ${user.username} (${reason}) - Socket: ${socket.id}`);
            removeUserSocket(userId, socket.id);

            // Broadcast updated online users list
            io.emit("get_online_users", getOnlineUserIds());
        });
    });

    return io;
};

/**
 * Utility getter for the initialized Socket.io instance
 * Can be used in Express controllers/services to emit real-time events.
 * @returns {import("socket.io").Server}
 */
export const getIO = () => {
    if (!io) {
        throw new Error("Socket.io has not been initialized!");
    }
    return io;
};

