import { io } from "socket.io-client";

// Backend URL where Socket.io is listening (undefined falls back to same-origin behind Nginx)
const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || undefined;

/**
 * Socket client configuration
 * - autoConnect: false -> Prevents automatic connection on app load before the user is authenticated
 * - withCredentials: true -> Automatically transmits HTTP-only cookies (accessToken) during the WebSocket handshake
 */
let socket = null;

export const getSocket = () => {
    if (!socket) {
        socket = io(SOCKET_URL, {
            autoConnect: false,
            withCredentials: true,
            transports: ["websocket", "polling"],
        });
    }
    return socket;
};

export const connectSocket = () => {
    const s = getSocket();
    if (!s.connected) {
        s.connect();
    }
    return s;
};

export const disconnectSocket = () => {
    if (socket && socket.connected) {
        socket.disconnect();
    }
};

