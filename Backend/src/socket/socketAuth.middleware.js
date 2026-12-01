import { parseCookie } from "cookie";
import jwt from "jsonwebtoken";
import User from "../Models/user.models.js";

/**
 * Helper to reliably parse cookies from the raw cookie header string
 * @param {string} cookieHeader 
 * @returns {Record<string, string>}
 */
const parseCookies = (cookieHeader) => {
    if (!cookieHeader) return {};
    try {
        if (typeof parseCookie === "function") {
            return parseCookie(cookieHeader);
        }
    } catch (e) {
        // Fallback parser if needed
    }

    return Object.fromEntries(
        cookieHeader.split(";").map((c) => {
            const [key, ...v] = c.trim().split("=");
            return [key, decodeURIComponent(v.join("="))];
        })
    );
};

/**
 * Socket.IO Authentication Middleware
 * Runs before any socket connection is accepted.
 * Validates the JWT accessToken from HTTP-only cookies (or handshake auth payload).
 */
export const socketAuthMiddleware = async (socket, next) => {
    try {
        const rawCookies = socket.handshake.headers.cookie || "";
        const parsedCookies = parseCookies(rawCookies);

        // Retrieve token from cookie or handshake auth fallback
        const token = parsedCookies.accessToken || socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication error: Token not found"));
        }

        // Verify the JWT token
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

        // Fetch user from database to ensure the account is valid
        const user = await User.findById(decodedToken._id).select(
            "-password -refreshToken"
        );

        if (!user) {
            return next(new Error("Authentication error: User does not exist"));
        }

        // Attach authenticated user information directly to socket object
        socket.user = user;
        next();
    } catch (error) {
        console.error("Socket authentication error:", error.message);
        return next(new Error("Authentication error: Invalid or expired token"));
    }
};
