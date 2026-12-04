
"use client";

import { useEffect, useState } from "react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalChats: 0,
    totalMessages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setError("Please login first.");
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/admin/stats",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load dashboard");
        }

        setStats(data.stats);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const cards = [
    { title: "Total Users", value: stats.totalUsers, icon: "👥" },
    { title: "Total Chats", value: stats.totalChats, icon: "💬" },
    { title: "Total Messages", value: stats.totalMessages, icon: "📨" },
  ];

  return (
    <main className="min-h-screen bg-gray-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="mt-2 text-gray-400">
          AI Chatbot activity and analytics
        </p>

        {loading ? (
          <p className="mt-8 text-gray-300">Loading dashboard...</p>
        ) : error ? (
          <p className="mt-8 text-red-400">{error}</p>
        ) : (
          <>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-gray-800 bg-gray-900 p-6 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-gray-400">{card.title}</p>
                    <span className="text-3xl">{card.icon}</span>
                  </div>

                  <p className="mt-4 text-4xl font-bold">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-gray-800 bg-gray-900 p-6">
              <h2 className="text-xl font-semibold">
                System Overview
              </h2>
              <p className="mt-3 text-gray-400">
                Your AI Chatbot admin panel is connected successfully.
              </p>
              <p className="mt-2 text-green-400">
                ● Backend Connected
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
