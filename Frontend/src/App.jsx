import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Register, Login, Chat } from "./pages";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { SocketProvider } from "./socket/index.js";

// Protected Route Component
const ProtectedChat = () => {
    const { authUser, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="h-screen bg-slate-950 flex items-center justify-center text-slate-400">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500 mr-3" />
                Loading Chat...
            </div>
        );
    }

    if (!authUser) {
        return <Navigate to="/login" replace />;
    }

    return <Chat />;
};

// Public Route (redirects to home if already logged in)
const PublicRoute = ({ children }) => {
    const { authUser, isLoading } = useAuth();

    if (isLoading) return null;
    if (authUser) return <Navigate to="/" replace />;

    return children;
};

export default function App() {
    return (
        <AuthProvider>
            <SocketProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/" element={<ProtectedChat />} />
                        <Route
                            path="/login"
                            element={
                                <PublicRoute>
                                    <Login />
                                </PublicRoute>
                            }
                        />
                        <Route
                            path="/register"
                            element={
                                <PublicRoute>
                                    <Register />
                                </PublicRoute>
                            }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </SocketProvider>
        </AuthProvider>
    );
}
