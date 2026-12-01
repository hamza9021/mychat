import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getSocket, connectSocket, disconnectSocket } from "./socketClient.js";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
    const { authUser } = useAuth();
    const [socketInstance, setSocketInstance] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState([]);

    useEffect(() => {
        // If the user is logged in, initiate the socket connection
        if (authUser?._id) {
            const socket = connectSocket();
            setSocketInstance(socket);

            const handleConnect = () => {
                console.log("🟢 [Socket Client Connected]:", socket.id);
                setIsConnected(true);
            };

            const handleDisconnect = (reason) => {
                console.log("🔴 [Socket Client Disconnected]:", reason);
                setIsConnected(false);
            };

            const handleOnlineUsers = (users) => {
                console.log("👥 [Online Users Updated]:", users);
                setOnlineUsers(users);
            };

            const handleConnectError = (error) => {
                console.error("⚠️ [Socket Connection Error]:", error.message);
                setIsConnected(false);
            };

            socket.on("connect", handleConnect);
            socket.on("disconnect", handleDisconnect);
            socket.on("get_online_users", handleOnlineUsers);
            socket.on("connect_error", handleConnectError);

            // Cleanup when authUser changes (e.g. logout) or component unmounts
            return () => {
                socket.off("connect", handleConnect);
                socket.off("disconnect", handleDisconnect);
                socket.off("get_online_users", handleOnlineUsers);
                socket.off("connect_error", handleConnectError);
                disconnectSocket();
                setSocketInstance(null);
                setIsConnected(false);
                setOnlineUsers([]);
            };
        } else {
            // Disconnect if user is logged out
            disconnectSocket();
            setSocketInstance(null);
            setIsConnected(false);
            setOnlineUsers([]);
        }
    }, [authUser]);

    // Send a real-time message through the socket
    const sendMessage = (receiverId, text, tempId, callback) => {
        const socket = getSocket();
        if (socket?.connected) {
            socket.emit("send_message", { receiverId, text, tempId }, callback);
        } else {
            console.warn("Cannot send message: Socket is not connected");
            if (typeof callback === "function") {
                callback({ success: false, error: "Socket not connected" });
            }
        }
    };

    // Emit typing indicator
    const emitTyping = (receiverId, isTyping) => {
        const socket = getSocket();
        if (socket?.connected && receiverId) {
            const event = isTyping ? "typing_start" : "typing_stop";
            socket.emit(event, { receiverId });
        }
    };

    return (
        <SocketContext.Provider
            value={{
                socket: socketInstance,
                isConnected,
                onlineUsers,
                sendMessage,
                emitTyping,
            }}
        >
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error("useSocket must be used within a SocketProvider");
    }
    return context;
};

