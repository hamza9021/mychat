import { getUserSocketIds } from "../socketStore.js";

/**
 * Registers chat-related socket events for an authenticated socket.
 * 
 * @param {import("socket.io").Server} io - Socket.io server instance
 * @param {import("socket.io").Socket} socket - Connected socket instance
 */
export const registerChatEvents = (io, socket) => {
    const sender = socket.user;

    /**
     * Send Direct Message Event
     * Client emits: 'send_message', { receiverId, text, tempId }
     */
    socket.on("send_message", async (data, ackCallback) => {
        try {
            const { receiverId, text, tempId } = data;

            if (!receiverId || !text?.trim()) {
                if (typeof ackCallback === "function") {
                    return ackCallback({ success: false, error: "Receiver and message text are required" });
                }
                return;
            }

            const messagePayload = {
                _id: Date.now().toString(), // Later this can be MongoDB _id
                senderId: sender._id.toString(),
                senderUsername: sender.username,
                receiverId,
                text: text.trim(),
                createdAt: new Date().toISOString(),
                tempId,
            };

            // Find receiver's active socket(s)
            const receiverSocketIds = getUserSocketIds(receiverId);

            // Forward the message to all active tabs/devices of the recipient
            receiverSocketIds.forEach((socketId) => {
                io.to(socketId).emit("receive_message", messagePayload);
            });

            // If an acknowledgment callback was passed by the client, respond with success
            if (typeof ackCallback === "function") {
                ackCallback({ success: true, message: messagePayload });
            }
        } catch (error) {
            console.error("Error processing send_message:", error);
            if (typeof ackCallback === "function") {
                ackCallback({ success: false, error: "Failed to send message" });
            }
        }
    });

    /**
     * Typing indicators
     */
    socket.on("typing_start", ({ receiverId }) => {
        if (!receiverId) return;
        const receiverSocketIds = getUserSocketIds(receiverId);
        receiverSocketIds.forEach((socketId) => {
            io.to(socketId).emit("user_typing", {
                userId: sender._id.toString(),
                username: sender.username,
                isTyping: true,
            });
        });
    });

    socket.on("typing_stop", ({ receiverId }) => {
        if (!receiverId) return;
        const receiverSocketIds = getUserSocketIds(receiverId);
        receiverSocketIds.forEach((socketId) => {
            io.to(socketId).emit("user_typing", {
                userId: sender._id.toString(),
                username: sender.username,
                isTyping: false,
            });
        });
    });
};

