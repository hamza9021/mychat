import { createContext, useContext, useState, useEffect } from "react";
import { userApi } from "../apis/users.apis.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [authUser, setAuthUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Check if user has an active session on first load
    useEffect(() => {
        const verifyUser = async () => {
            try {
                const response = await userApi.getCurrentUser();
                if (response?.data) {
                    setAuthUser(response.data);
                }
            } catch (error) {
                // Not logged in or expired token
                setAuthUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        verifyUser();
    }, []);

    const login = (userData) => {
        setAuthUser(userData);
    };

    const logout = async () => {
        try {
            await userApi.logoutUser();
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            setAuthUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ authUser, setAuthUser, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

