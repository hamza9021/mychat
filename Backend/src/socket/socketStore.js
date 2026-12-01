/**
 * Socket Store
 * Keeps track of online users and their active socket IDs in memory.
 * 
 * Note: A single user might open multiple browser tabs or devices, 
 * so each userId maps to a Set of socket IDs.
 */

// Key: userId (String) -> Value: Set of socketIds (Set<String>)
const userSocketMap = new Map();

/**
 * Add a user's socket connection
 * @param {string} userId 
 * @param {string} socketId 
 */
export const addUserSocket = (userId, socketId) => {
    if (!userSocketMap.has(userId)) {
        userSocketMap.set(userId, new Set());
    }
    userSocketMap.get(userId).add(socketId);
};

/**
 * Remove a user's socket connection on disconnect
 * @param {string} userId 
 * @param {string} socketId 
 */
export const removeUserSocket = (userId, socketId) => {
    if (userSocketMap.has(userId)) {
        const sockets = userSocketMap.get(userId);
        sockets.delete(socketId);

        // If the user has no more active socket connections (closed all tabs), remove them
        if (sockets.size === 0) {
            userSocketMap.delete(userId);
        }
    }
};

/**
 * Get all active socket IDs for a given user ID
 * Used when emitting direct messages to a specific recipient.
 * @param {string} userId 
 * @returns {string[]} array of socket IDs
 */
export const getUserSocketIds = (userId) => {
    const sockets = userSocketMap.get(userId);
    return sockets ? Array.from(sockets) : [];
};

/**
 * Check if a user is currently online
 * @param {string} userId 
 * @returns {boolean}
 */
export const isUserOnline = (userId) => {
    return userSocketMap.has(userId);
};

/**
 * Get all currently online user IDs
 * @returns {string[]} array of user IDs
 */
export const getOnlineUserIds = () => {
    return Array.from(userSocketMap.keys());
};

