import axiosInstance from "./AxiosInstance/axios.js";

class User {
    registerUser = async (userData) => {
        try {
            const response = await axiosInstance.post("/v1/users/register", userData);
            return response.data;
        } catch (error) {
            console.error("Error registering user:", error);
            throw error;
        }
    };

    loginUser = async (loginData) => {
        try {
            const response = await axiosInstance.post("/v1/users/login", loginData);
            return response.data;
        } catch (error) {
            console.error("Error logging in user:", error);
            throw error;
        }
    };

    getCurrentUser = async () => {
        try {
            const response = await axiosInstance.get("/v1/users/me");
            return response.data;
        } catch (error) {
            console.error("Error fetching current user:", error);
            throw error;
        }
    };

    logoutUser = async () => {
        try {
            const response = await axiosInstance.post("/v1/users/logout");
            return response.data;
        } catch (error) {
            console.error("Error logging out:", error);
            throw error;
        }
    };

    getAllUsers = async () => {
        try {
            const response = await axiosInstance.get("/v1/users/all");
            return response.data;
        } catch (error) {
            console.error("Error fetching users:", error);
            throw error;
        }
    };
}


export const userApi = new User();