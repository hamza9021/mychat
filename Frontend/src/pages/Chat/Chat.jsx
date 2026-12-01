import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../socket/index.js";
import { userApi } from "../../apis/users.apis.js";
import { useNavigate } from "react-router-dom";

const Chat = () => {
    const { authUser, logout } = useAuth();
    const { socket, isConnected, onlineUsers, sendMessage, emitTyping } = useSocket();
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [partnerTyping, setPartnerTyping] = useState(false);

    const typingTimeoutRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Auto-scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, partnerTyping]);

    // Fetch list of all other users to chat with
    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await userApi.getAllUsers();
                if (response?.data) {
                    setUsers(response.data);
                }
            } catch (error) {
                console.error("Failed to load users:", error);
            }
        };

        if (authUser) {
            fetchUsers();
        }
    }, [authUser]);

    // Listen for incoming messages and typing events for the active conversation
    useEffect(() => {
        if (!socket) return;

        const handleReceiveMessage = (newMessage) => {
            // Only append message if it belongs to the selected conversation
            if (
                selectedUser &&
                (newMessage.senderId === selectedUser._id || newMessage.receiverId === selectedUser._id)
            ) {
                setMessages((prev) => [...prev, newMessage]);
            }
        };

        const handleUserTyping = ({ userId, isTyping: typingStatus }) => {
            if (selectedUser && userId === selectedUser._id) {
                setPartnerTyping(typingStatus);
            }
        };

        socket.on("receive_message", handleReceiveMessage);
        socket.on("user_typing", handleUserTyping);

        return () => {
            socket.off("receive_message", handleReceiveMessage);
            socket.off("user_typing", handleUserTyping);
        };
    }, [socket, selectedUser]);

    // Handle typing indicator emission
    const handleInputChange = (e) => {
        setInputText(e.target.value);

        if (!selectedUser) return;

        if (!isTyping) {
            setIsTyping(true);
            emitTyping(selectedUser._id, true);
        }

        // Reset timeout
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            emitTyping(selectedUser._id, false);
        }, 1500);
    };

    // Send message handler
    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!inputText.trim() || !selectedUser) return;

        const messageData = {
            receiverId: selectedUser._id,
            text: inputText.trim(),
            tempId: Date.now().toString(),
        };

        sendMessage(selectedUser._id, inputText.trim(), messageData.tempId, (ack) => {
            if (ack?.success) {
                // Add message directly to local chat view
                setMessages((prev) => [...prev, ack.message]);
            }
        });

        setInputText("");
        setIsTyping(false);
        emitTyping(selectedUser._id, false);
    };

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    return (
        <div className="flex h-screen bg-slate-900 text-slate-100 font-sans">
            {/* Sidebar */}
            <div className="w-80 border-r border-slate-800 flex flex-col bg-slate-950">
                {/* Header */}
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img
                            src={authUser?.profilePicture || "https://via.placeholder.com/40"}
                            alt={authUser?.username}
                            className="w-10 h-10 rounded-full object-cover border border-slate-700"
                        />
                        <div>
                            <p className="font-semibold text-sm">{authUser?.username}</p>
                            <span className="flex items-center gap-1.5 text-xs text-slate-400">
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        isConnected ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                                    }`}
                                />
                                {isConnected ? "Connected" : "Disconnected"}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-xs text-rose-400 hover:text-rose-300 transition-colors border border-rose-900 px-2 py-1 rounded"
                    >
                        Logout
                    </button>
                </div>

                {/* User List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    <p className="text-xs uppercase tracking-wider text-slate-500 px-3 py-2 font-medium">
                        Contacts ({users.length})
                    </p>
                    {users.map((user) => {
                        const isUserOnline = onlineUsers.includes(user._id);
                        const isCurrentSelected = selectedUser?._id === user._id;

                        return (
                            <button
                                key={user._id}
                                onClick={() => {
                                    setSelectedUser(user);
                                    setMessages([]); // Reset chat or fetch history
                                }}
                                className={`w-full flex items-center gap-3 p-3 rounded-xl transition text-left ${
                                    isCurrentSelected
                                        ? "bg-indigo-600 text-white"
                                        : "hover:bg-slate-900 text-slate-300"
                                }`}
                            >
                                <div className="relative">
                                    <img
                                        src={user.profilePicture}
                                        alt={user.username}
                                        className="w-10 h-10 rounded-full object-cover"
                                    />
                                    {isUserOnline && (
                                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-950 rounded-full" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm truncate">{user.username}</p>
                                    <p className="text-xs text-slate-400">
                                        {isUserOnline ? "Online" : "Offline"}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col bg-slate-900">
                {selectedUser ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center gap-3">
                            <img
                                src={selectedUser.profilePicture}
                                alt={selectedUser.username}
                                className="w-10 h-10 rounded-full object-cover"
                            />
                            <div>
                                <h3 className="font-semibold text-sm">{selectedUser.username}</h3>
                                <p className="text-xs text-slate-400">
                                    {partnerTyping ? (
                                        <span className="text-indigo-400 font-medium animate-pulse">
                                            Typing...
                                        </span>
                                    ) : onlineUsers.includes(selectedUser._id) ? (
                                        "Online"
                                    ) : (
                                        "Offline"
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Messages Box */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {messages.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                                    Start a conversation with {selectedUser.username} 👋
                                </div>
                            ) : (
                                messages.map((msg, index) => {
                                    const isMe = msg.senderId === authUser?._id;
                                    return (
                                        <div
                                            key={msg._id || index}
                                            className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                                        >
                                            <div
                                                className={`max-w-md px-4 py-2 rounded-2xl text-sm ${
                                                    isMe
                                                        ? "bg-indigo-600 text-white rounded-br-none"
                                                        : "bg-slate-800 text-slate-200 rounded-bl-none"
                                                }`}
                                            >
                                                <p>{msg.text}</p>
                                                <span className="block text-[10px] text-right mt-1 opacity-70">
                                                    {new Date(msg.createdAt).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Footer */}
                        <form
                            onSubmit={handleSendMessage}
                            className="p-4 border-t border-slate-800 bg-slate-950 flex gap-2"
                        >
                            <input
                                type="text"
                                placeholder={`Message ${selectedUser.username}...`}
                                value={inputText}
                                onChange={handleInputChange}
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition"
                            />
                            <button
                                type="submit"
                                disabled={!inputText.trim()}
                                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition"
                            >
                                Send
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                        <div className="text-4xl mb-3">💬</div>
                        <p className="text-base font-medium">Select a user to begin chatting</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Chat;

