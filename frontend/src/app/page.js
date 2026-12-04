
"use client";

import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";

const API_URL = "https://ai-chatbot-backend-9lgx.onrender.com/api";
const SOCKET_URL = "https://ai-chatbot-backend-9lgx.onrender.com";

export default function Home() {
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [theme, setTheme] = useState("dark");
const [chatbotName, setChatbotName] = useState("AI Assistant");
const [settingsOpen, setSettingsOpen] = useState(false);
const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [token, setToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

const [isListening, setIsListening] = useState(false);

const startVoiceInput = () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setError("Voice search is not supported. Please use Google Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "hi-IN";
  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    setIsListening(true);
    setError("");
  };

  recognition.onresult = (event) => {
    const spokenText = event.results[0][0].transcript;
    setMessage((previous) =>
      previous ? previous + " " + spokenText : spokenText
    );
  };

  recognition.onerror = () => {
    setError("Voice input failed. Please try again.");
  };

  recognition.onend = () => {
    setIsListening(false);
  };

  recognition.start();
};


 // Restore Login Token
useEffect(() => {
  const savedToken = localStorage.getItem("token");
  if (savedToken) {
    setToken(savedToken);
  }
}, []);

// Load User Preferences
useEffect(() => {
  const loadPreferences = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/auth/preferences`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load preferences");
      }

      setTheme(data.preferences?.theme || "dark");
      setChatbotName(data.preferences?.chatbotName || "AI Assistant");

    } catch (error) {
      console.error("Preferences Error:", error.message);
    }
  };

  loadPreferences();
}, [token]);

// Save User Preferences
const savePreferences = async () => {
  try {
    const response = await fetch(`${API_URL}/auth/preferences`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        theme,
        chatbotName,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to save preferences");
    }

    setTheme(data.preferences.theme);
    setChatbotName(data.preferences.chatbotName);
    setSettingsOpen(false);
    setError("");

    alert("Settings saved successfully!");

  } catch (error) {
    setError(error.message);
  }
};

// Socket.io Connection
useEffect(() => {
  if (!token) return;

 const socket = io(SOCKET_URL, {
  auth: {
    token: token
  }
});
  socketRef.current = socket;

  socket.on("connect", () => {
    console.log("Socket Connected:", socket.id);
    setIsSocketConnected(true);
  });

  socket.on("disconnect", () => {
    console.log("Socket Disconnected");
    setIsSocketConnected(false);
  });

  socket.on("connect_error", (error) => {
    console.error("Socket Connection Error:", error.message);
    setIsSocketConnected(false);
  });

  socket.on("socket-error", (data) => {
  console.error("Socket Authorization Error:", data.message);
});

  return () => {
    socket.disconnect();
    socketRef.current = null;
    setIsSocketConnected(false);
  };
}, [token]);

// Receive Real-time AI Messages
useEffect(() => {
  if (!socketRef.current || !isSocketConnected || !chatId) {
    return;
  }

  const handleNewMessage = (data) => {
    if (data.chatId !== chatId) return;

    setMessages((prevMessages) => {
      const alreadyExists = prevMessages.some(
        (msg) => msg._id && msg._id === data.message._id
      );

      if (alreadyExists) return prevMessages;

      return [...prevMessages, data.message];
    });

    console.log("Real-time Message Received:", data.message);
  };

  socketRef.current.on("new-message", handleNewMessage);

  return () => {
    socketRef.current?.off("new-message", handleNewMessage);
  };
}, [chatId, isSocketConnected]);

// Join Selected Chat Room
useEffect(() => {
  if (socketRef.current && isSocketConnected && chatId) {
    socketRef.current.emit("join-chat", chatId);
    console.log("Joined Chat Room:", chatId);
  }
}, [chatId, isSocketConnected]);

// Auto Scroll to Latest Message
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({
    behavior: "smooth",
    block: "end",
  });
}, [messages, loading]);

  // Login or Register
  const handleAuth = async () => {
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter email and password");
      return;
    }

    if (isRegister && !name.trim()) {
      setError("Please enter your name");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? "register" : "login";

      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isRegister
            ? { name, email, password }
            : { email, password }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (!data.token) {
        throw new Error("Token was not received from server");
      }

      localStorage.setItem("token", data.token);
      setToken(data.token);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load Chat History
  const loadChatHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/chats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load chat history");
      }

      setChatHistory(data.chats || []);
    } catch (err) {
      setError(err.message);
    }
  };

  // Load history after login
  useEffect(() => {
    if (token) {
      loadChatHistory();
    }
  }, [token]);

  // Create New Chat
  const createNewChat = async () => {
    setError("");

    try {
      const response = await fetch(`${API_URL}/chats`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create chat");
      }

      setChatId(data.chat._id);
      setMessages([]);
      await loadChatHistory();

      return data.chat._id;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Open Previous Chat
  const openChat = (chat) => {
    setChatId(chat._id);
    setMessages(chat.messages || []);
    setError("");
  };

  // Delete Chat
  const deleteChat = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this chat?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/chats/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete chat");
      }

      setChatHistory((previous) =>
        previous.filter((chat) => chat._id !== id)
      );

      if (chatId === id) {
        setChatId("");
        setMessages([]);
      }

      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  // Rename Chat
const renameChat = async (id) => {
  const newTitle = window.prompt("Enter new chat name:");

  if (!newTitle || !newTitle.trim()) return;

  try {
    const response = await fetch(`${API_URL}/chats/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: newTitle.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to rename chat");
    }

    setChatHistory((previous) =>
      previous.map((chat) =>
        chat._id === id ? data.chat : chat
      )
    );

    setError("");
  } catch (err) {
    setError(err.message);
  }
};

// Rate AI Message
const rateMessage = async (messageId, rating) => {
  try {
    const response = await fetch(
      `${API_URL}/chats/${chatId}/message/${messageId}/rating`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Rating failed");
    }

    setMessages((previous) =>
      previous.map((item) =>
        item._id === messageId
          ? { ...item, rating: data.rating }
          : item
      )
    );

    setError("");
  } catch (err) {
    setError(err.message);
  }
};

  // Send Message to AI
  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessage("");
    setError("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setLoading(true);

    try {
      let currentChatId = chatId;

      if (!currentChatId) {
        currentChatId = await createNewChat();
      }

      const response = await fetch(
        `${API_URL}/chats/${currentChatId}/message`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: userMessage,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI response failed");
      }

      const aiMessage = data.chat.messages
        .filter((item) => item.role === "assistant")
        .slice(-1)[0];

if (aiMessage) {
  setMessages((previous) => {
    const alreadyExists = previous.some(
      (item) => item._id === aiMessage._id
    );

    return alreadyExists
      ? previous
      : [...previous, aiMessage];
  });
}

      await loadChatHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setChatId("");
    setMessages([]);
    setChatHistory([]);
    setEmail("");
    setPassword("");
    setError("");
  };

  // Login / Register Screen
  if (!token) {
    return (
      <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-8">
          <h1 className="text-3xl font-bold text-blue-400 text-center mb-2">
            AI Chatbot
          </h1>

          <p className="text-gray-400 text-center mb-8">
            {isRegister ? "Create your account" : "Login to continue"}
          </p>

          {isRegister && (
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-800 rounded-xl p-3 mb-4 outline-none"
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-800 rounded-xl p-3 mb-4 outline-none"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-gray-800 rounded-xl p-3 mb-4 outline-none"
          />

          {error && (
            <p className="text-red-400 text-sm mb-4">
              {error}
            </p>
          )}

          <button
            onClick={handleAuth}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-3 rounded-xl font-semibold"
          >
            {loading
              ? "Please wait..."
              : isRegister
              ? "Register"
              : "Login"}
          </button>

          <p className="text-center text-gray-400 mt-6 text-sm">
            {isRegister
              ? "Already have an account?"
              : "New user?"}{" "}

            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-blue-400 hover:underline"
            >
              {isRegister ? "Login" : "Create Account"}
            </button>
          </p>
        </div>
      </main>
    );
  }

  // Main Chat Screen
  return (
    <main
  className={`h-screen overflow-hidden flex ${
    theme === "light"
      ? "bg-gray-100 text-gray-900"
      : "bg-gray-950 text-white"
  }`}
>

      {/* Sidebar */}
      <aside
  className={`w-64 border-r p-4 flex flex-col ${
    theme === "light"
      ? "bg-white border-gray-200 text-gray-900"
      : "bg-gray-900 border-gray-800 text-white"
  }`}
>

<h2 className="text-xl font-bold text-blue-400 mb-6">
  {chatbotName}
</h2>

        <button
          onClick={createNewChat}
          className="w-full bg-blue-600 hover:bg-blue-700 p-3 rounded-xl mb-6"
        >
          + New Chat
        </button>

        <h3 className="text-gray-400 text-sm mb-3">
          Chat History
        </h3>

        <div className="flex-1 overflow-y-auto space-y-2">

          {chatHistory.length === 0 && (
            <p className="text-gray-500 text-sm">
              No chats available
            </p>
          )}
          <input
  type="text"
  placeholder="Search chats..."
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value)}
  className={`w-full p-2 rounded-lg mb-3 outline-none ${
  theme === "light"
    ? "bg-gray-100 text-gray-900 border border-gray-300"
    : "bg-gray-800 text-white"
}`}
/>

          {chatHistory
  .filter((chat) =>
    (chat.title || "New Chat")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  )
  .map((chat) => (
            <div
              key={chat._id}
              className="flex items-center gap-2 mb-2"
            >
              <div className="flex-1 min-w-0">
  <button
    onClick={() => openChat(chat)}
    className={`w-full text-left p-3 rounded-lg text-sm truncate ${
      chatId === chat._id
        ? "bg-gray-700"
        : "hover:bg-gray-800"
    }`}
  >
    {chat.title || "New Chat"}
  </button>

  {/* Chat Category Dropdown */}
  <select
    value={chat.category || "General"}
    onChange={async (e) => {
      const category = e.target.value;

      try {
        const response = await fetch(
          `${API_URL}/chats/${chat._id}/category`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ category }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Category update failed");
        }

        setChatHistory((previous) =>
          previous.map((item) =>
            item._id === chat._id ? data.chat : item
          )
        );

      } catch (err) {
        setError(err.message);
      }
    }}
    className={`w-full mt-1 p-2 rounded-lg text-xs outline-none ${
      theme === "light"
        ? "bg-gray-100 text-gray-900"
        : "bg-gray-800 text-white"
    }`}
  >
    <option value="General">General</option>
    <option value="Study">Study</option>
    <option value="Coding">Coding</option>
    <option value="Work">Work</option>
    <option value="Personal">Personal</option>
  </select>
</div>

              <button
  onClick={() => renameChat(chat._id)}
  className="text-blue-400 hover:text-blue-300 px-2"
  title="Rename Chat"
>
  ✏️
</button>

              <button
                onClick={() => deleteChat(chat._id)}
                className="text-red-400 hover:text-red-300 px-2"
                title="Delete Chat"
              >
                🗑️
              </button>
            </div>
          ))}

        </div>

        <button
  onClick={() => setSettingsOpen(!settingsOpen)}
  className="text-blue-400 hover:bg-gray-800 p-3 rounded-lg mt-2"
>
  ⚙️ Settings
</button>

        <button
          onClick={handleLogout}
          className="text-red-400 hover:bg-gray-800 p-3 rounded-lg mt-4"
        >
          Logout
        </button>

      </aside>

      {/* Main Chat Area */}
      <section className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">

        {/* Settings Panel */}
{settingsOpen && (
  <div
  className={`fixed top-20 right-6 z-50 w-80 border rounded-xl p-5 shadow-xl ${
    theme === "light"
      ? "bg-white border-gray-200 text-gray-900"
      : "bg-gray-900 border-gray-700 text-white"
  }`}
>

    <h2 className="text-xl font-bold mb-4 text-blue-400">
      Personalization Settings
    </h2>

    <label className="block text-sm mb-2">
      Chatbot Name
    </label>

    <input
      type="text"
      value={chatbotName}
      onChange={(e) => setChatbotName(e.target.value)}
      maxLength={40}
      className="w-full bg-gray-800 p-3 rounded-lg mb-4 outline-none"
      placeholder="Enter chatbot name"
    />

    <label className="block text-sm mb-2">
      Theme
    </label>

    <select
      value={theme}
      onChange={(e) => setTheme(e.target.value)}
      className="w-full bg-gray-800 p-3 rounded-lg mb-5 outline-none"
    >
      <option value="dark">Dark Mode</option>
      <option value="light">Light Mode</option>
    </select>

    <div className="flex gap-3">
      <button
        onClick={savePreferences}
        className="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg"
      >
        Save
      </button>

      <button
        onClick={() => setSettingsOpen(false)}
        className="flex-1 bg-gray-700 hover:bg-gray-600 p-3 rounded-lg"
      >
        Cancel
      </button>
    </div>

  </div>
)}

        <header
  className={`border-b p-5 flex justify-between items-center ${
    theme === "light"
      ? "bg-white border-gray-200 text-gray-900"
      : "bg-gray-950 border-gray-800 text-white"
  }`}
>

<h1 className="text-xl font-bold">
  {chatbotName}
</h1>

<span className={`text-sm ${
  isSocketConnected ? "text-green-400" : "text-red-400"
}`}>
  ● {isSocketConnected ? "Online" : "Connecting..."}
</span>
        </header>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">

          {messages.length === 0 && (
            <div className="text-center mt-20">

              <h2 className="text-3xl font-bold mb-3">
  Hello! Welcome to {chatbotName}
</h2>

              <p className="text-gray-400">
                How can I help you today?
              </p>

            </div>
          )}

          <div className="max-w-3xl mx-auto space-y-4">

            {messages.map((item, index) => (
              <div
                key={item._id || index}
                className={`flex ${
                  item.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >

                <div
                  className={`max-w-[85%] rounded-2xl p-4 whitespace-pre-wrap ${
  item.role === "user"
    ? "bg-blue-600 text-white"
    : theme === "light"
    ? "bg-white border border-gray-200 text-gray-900"
    : "bg-gray-800 border border-gray-700 text-white"
}`}
                >

                  <p className="text-xs text-gray-300 mb-2">
  {item.role === "user"
    ? "You"
    : chatbotName}
</p>

                  {item.content}

                  {/* AI Message Rating Buttons */}
{item.role === "assistant" && item._id && (
  <div className="flex gap-3 mt-3">
    <button
      onClick={() => rateMessage(item._id, "good")}
      className={`text-sm px-3 py-1 rounded-lg ${
        item.rating === "good"
          ? "bg-green-600 text-white"
          : "bg-gray-700 hover:bg-green-700"
      }`}
      title="Helpful"
    >
      👍
    </button>

    <button
      onClick={() => rateMessage(item._id, "bad")}
      className={`text-sm px-3 py-1 rounded-lg ${
        item.rating === "bad"
          ? "bg-red-600 text-white"
          : "bg-gray-700 hover:bg-red-700"
      }`}
      title="Not Helpful"
    >
      👎
    </button>
  </div>
)}
                  <p className="text-xs text-gray-400 mt-2 text-right">
  {item.createdAt
    ? new Date(item.createdAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      })
    : ""}
</p>

                </div>
              </div>
            ))}

            {loading && (
  <p className="text-blue-400 animate-pulse">
    AI is thinking...
  </p>
)}

{/* Auto Scroll Target */}
<div ref={messagesEndRef} />

          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="text-red-400 text-sm px-5">
            {error}
          </p>
        )}

        {/* Message Input */}
        <div className="flex-shrink-0 w-full max-w-3xl mx-auto p-5">

          <div
  className={`border rounded-2xl p-3 flex gap-3 ${
    theme === "light"
      ? "bg-white border-gray-300"
      : "bg-gray-900 border-gray-700"
  }`}
>

            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Ask me anything..."
              className={`flex-1 bg-transparent outline-none p-2 ${
  theme === "light" ? "text-gray-900" : "text-white"
}`}
            />

            <button
  type="button"
  onClick={startVoiceInput}
  className={`px-4 py-2 rounded-xl ${
    isListening ? "bg-red-600" : "bg-gray-700 hover:bg-gray-600"
  }`}
  title={isListening ? "Listening..." : "Voice Input"}
>
  {isListening ? "Listening..." : "🎤"}
</button>

            <button
              onClick={sendMessage}
              disabled={loading || !message.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2 rounded-xl"
            >
              Send
            </button>

          </div>
        </div>



      </section>
    </main>
  );
}
