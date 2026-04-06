"use client";
import { useState, useRef, useEffect } from "react";

function renderMessage(content) {
  const ticketMatch = content.match(
    /Ticket ID:\s*\*\*(TKT-\d+)\*\*[\s\S]*?Status:\s*(\w+)[\s\S]*?Priority:\s*(\w+)/
  );

  if (ticketMatch) {
    const [, ticketId, status, priority] = ticketMatch;
    const beforeTicket = content.split("✅")[0].trim();
    const priorityColor = {
      Critical: "#E24B4A",
      High: "#EF9F27",
      Medium: "#378ADD",
      Low: "#5DCAA5",
    }[priority] || "#378ADD";

    return (
      <div>
        {beforeTicket && <p style={{ marginBottom: "10px" }}>{beforeTicket}</p>}
        <div style={{
          background: "#0a1628",
          border: "0.5px solid #185fa5",
          borderRadius: "10px",
          padding: "14px 16px",
          marginTop: "6px",
          fontSize: "13px",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ color: "#85b7eb", fontWeight: 500, fontSize: "14px" }}>
              {ticketId}
            </span>
            <span style={{
              background: "#1d9e75",
              color: "#e1f5ee",
              borderRadius: "20px",
              padding: "2px 10px",
              fontSize: "11px",
            }}>
              {status}
            </span>
          </div>
          <div style={{ borderTop: "0.5px solid #1e2d45", paddingTop: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#6b7280" }}>Priority</span>
              <span style={{ color: priorityColor, fontWeight: 500 }}>{priority}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#6b7280" }}>Assigned to</span>
              <span style={{ color: "#c8cdd8" }}>IT Support Team</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#6b7280" }}>Response time</span>
              <span style={{ color: "#c8cdd8" }}>Within 4 hours</span>
            </div>
          </div>
        </div>
        <p style={{ color: "#5dcaa5", fontSize: "12px", marginTop: "8px" }}>
          Our IT team will reach out to you shortly.
        </p>
      </div>
    );
  }

  return <span className="whitespace-pre-wrap">{content}</span>;
}

export default function Home() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm Alex, your IT Service Desk assistant 👋 Before we start, could I get your name and work email?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!loading) {
      inputRef.current?.focus();
    }
  }, [loading]);

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await res.json();
      const cleanMessage = data.message
        .replace(/<function=.*?<\/function>/gs, "")
        .replace(/<tool_call>.*?<\/tool_call>/gs, "")
        .replace(/\[\s*{.*?}\s*\]/gs, "")
        .trim();

      setMessages([
        ...updatedMessages,
        { role: "assistant", content: cleanMessage },
      ]);
    } catch (err) {
      console.error(err);
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: "I'm experiencing high load right now. Please wait 10 seconds and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0d14] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl flex flex-col h-[90vh] bg-[#0f1117] border border-[#2a2d3a] rounded-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-[#161b27] px-5 py-4 flex items-center gap-3 border-b border-[#2a2d3a]">
          <div className="w-10 h-10 rounded-full bg-[#1a3a5c] flex items-center justify-center text-[#85b7eb] font-medium text-sm">
            AI
          </div>
          <div>
            <p className="text-[#e8eaf0] font-medium text-sm">Alex — IT Service Desk</p>
            <p className="text-[#5dcaa5] text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5dcaa5] inline-block"></span>
              Online
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[#4b5063] text-xs">Powered by</span>
            <span className="text-[#85b7eb] text-xs font-medium">Groq + Llama 3.3</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2 max-w-[85%] ${
                msg.role === "user" ? "self-end flex-row-reverse" : "self-start"
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0 mt-1 ${
                  msg.role === "user"
                    ? "bg-[#0c447c] text-[#b5d4f4]"
                    : "bg-[#1a3a5c] text-[#85b7eb]"
                }`}
              >
                {msg.role === "user" ? "You" : "AI"}
              </div>

              {/* Bubble */}
              <div
                className={`px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#185fa5] text-[#e6f1fb] rounded-xl rounded-tr-sm whitespace-pre-wrap"
                    : "bg-[#1e2535] text-[#c8cdd8] border border-[#2a2d3a] rounded-xl rounded-tl-sm"
                }`}
              >
                {msg.role === "assistant"
                  ? renderMessage(msg.content)
                  : msg.content}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex gap-2 self-start max-w-[85%]">
              <div className="w-7 h-7 rounded-full bg-[#1a3a5c] flex items-center justify-center text-[11px] text-[#85b7eb] flex-shrink-0 mt-1">
                AI
              </div>
              <div className="bg-[#1e2535] border border-[#2a2d3a] rounded-xl rounded-tl-sm px-4 py-3 flex gap-1 items-center">
                <span className="w-2 h-2 bg-[#85b7eb] rounded-full animate-bounce [animation-delay:0ms]"></span>
                <span className="w-2 h-2 bg-[#85b7eb] rounded-full animate-bounce [animation-delay:150ms]"></span>
                <span className="w-2 h-2 bg-[#85b7eb] rounded-full animate-bounce [animation-delay:300ms]"></span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-4 bg-[#161b27] border-t border-[#2a2d3a] flex gap-3 items-center">
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your IT issue..."
            disabled={loading}
            className="flex-1 bg-[#0f1117] border border-[#2a2d3a] rounded-xl px-4 py-3 text-sm text-[#c8cdd8] placeholder-[#4b5063] outline-none focus:border-[#185fa5] transition-colors disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            className="bg-[#185fa5] hover:bg-[#1a6ab8] disabled:opacity-50 text-[#e6f1fb] text-sm px-5 py-3 rounded-xl transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </main>
  );
}