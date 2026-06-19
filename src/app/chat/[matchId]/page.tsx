"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender_name?: string;
}

export default function ChatPage() {
  const params = useParams();
  const matchId = params.matchId as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(`sparkdates_participant_chat`);
    if (stored) {
      const parsed = JSON.parse(stored);
      setParticipantId(parsed.id);
    }
  }, []);

  useEffect(() => {
    const fetchMessages = async () => {
      const { data: msgs } = await supabase
        .from("messages")
        .select("id, sender_id, content, created_at")
        .eq("match_id", matchId)
        .order("created_at");

      if (msgs) {
        const senderIds = [...new Set(msgs.map((m) => m.sender_id))];
        const { data: parts } = await supabase
          .from("participants")
          .select("id, name")
          .in("id", senderIds);

        const nameMap = new Map<string, string>();
        parts?.forEach((p) => nameMap.set(p.id, p.name));

        const enriched = msgs.map((m) => ({
          ...m,
          sender_name: nameMap.get(m.sender_id) || "Unknown",
        }));

        setMessages(enriched);

        // Find partner name
        if (participantId) {
          const partner = enriched.find((m) => m.sender_id !== participantId);
          if (partner) setPartnerName(partner.sender_name || "");
        }
      }
      setLoading(false);
    };

    if (matchId) fetchMessages();

    // Real-time subscription
    const channel = supabase
      .channel("chat-messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
        async (payload) => {
          const newMsg = payload.new as Message;
          // Fetch sender name
          const { data: part } = await supabase
            .from("participants")
            .select("name")
            .eq("id", newMsg.sender_id)
            .single();

          setMessages((prev) => [
            ...prev,
            { ...newMsg, sender_name: part?.name || "Unknown" },
          ]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, participantId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !participantId) return;

    const content = newMessage.trim();
    setNewMessage("");

    await supabase.from("messages").insert([
      {
        match_id: matchId,
        sender_id: participantId,
        content,
      },
    ]);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin"></div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center">
            <span className="text-xl">💜</span>
          </div>
          <div>
            <h1 className="font-bold text-gray-900">{partnerName || "Chat"}</h1>
            <p className="text-emerald-500 text-xs font-medium">Mutual match</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-lg mx-auto space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-4xl mb-3">👋</div>
              <p className="text-gray-400 mb-6">Say hello! You matched with {partnerName}.</p>
              {/* Quick Reply Pills */}
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  "Loved your vibe! ☺️",
                  "Coffee this week? ☕",
                  "What was your favorite round?",
                ].map((quick) => (
                  <button
                    key={quick}
                    onClick={() => {
                      if (!participantId) return;
                      supabase.from("messages").insert([{ match_id: matchId, sender_id: participantId, content: quick }]);
                    }}
                    className="bg-white border border-rose-100 hover:border-rose-300 hover:bg-rose-50 text-rose-500 text-sm font-medium px-4 py-2 rounded-full transition-all"
                  >
                    {quick}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === participantId;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-2xl ${
                      isMine
                        ? "bg-blue-500 text-white rounded-br-md"
                        : "bg-white border border-gray-100 text-gray-900 rounded-bl-md"
                    }`}
                  >
                    {!isMine && (
                      <p className="text-xs text-rose-400 font-semibold mb-1">{msg.sender_name}</p>
                    )}
                    <p className="text-sm">{msg.content}</p>
                    <p className={`text-xs mt-1 ${isMine ? "text-blue-100" : "text-gray-400"}`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-100 px-4 py-3">
        <form onSubmit={sendMessage} className="max-w-lg mx-auto flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-300"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold px-6 py-3 rounded-2xl shadow-lg shadow-rose-200 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}
