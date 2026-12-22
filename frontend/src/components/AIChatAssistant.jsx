import { useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Minus, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { getAssistantResponse } from "../services/aiAssistant";
import ChatMessage from "./ai-assistant/ChatMessage";

const suggestions = [
  "Help me navigate HMS.",
  "How do I register a patient?",
  "Explain today's dashboard.",
  "Help with appointments.",
  "Where can I find doctor information?",
  "Show me the hospital departments.",
];

const welcome = {
  role: "assistant",
  content: "Hello! I'm your HMS AI Assistant. How can I help you today?",
};

export default function AIChatAssistant() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, open, minimized]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const closeChat = () => {
      setOpen(false);
      setMinimized(false);
    };
    window.addEventListener("hms:close-chat", closeChat);
    return () => window.removeEventListener("hms:close-chat", closeChat);
  }, []);

  async function sendMessage(text, isRetry = false) {
    const cleanText = text.trim();
    if (!cleanText || loading) return;

    const conversation = messages
      .filter((message) => !message.error)
      .map(({ role, content, context }) => ({ role, content, context }))
      .slice(-23);
    if (!isRetry) {
      conversation.push({ role: "user", content: cleanText });
      setMessages((current) => [...current, { role: "user", content: cleanText }]);
      setDraft("");
    }

    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await getAssistantResponse(cleanText, conversation, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setMessages((current) => [...current, {
        role: "assistant",
        content: result.answer,
        mode: result.mode || "demo",
        cards: result.cards || [],
        context: result.context,
      }]);
    } catch (error) {
      if (error.name === "AbortError") return;
      setMessages((current) => [...current, {
        role: "assistant",
        content: error.message || "The HMS assistant is temporarily unavailable. Please try again.",
        error: true,
        retryText: cleanText,
      }]);
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }

  function clearConversation() {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setMessages([welcome]);
    setDraft("");
  }

  function handleMessageAction(action, value) {
    if (action === "retry") {
      sendMessage(value, true);
    } else {
      sendMessage(action);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(draft);
  }

  return (
    <div className="hms-chat-root">
      {open && (
        <section
          className={`hms-chat-panel${minimized ? " is-minimized" : ""}`}
          aria-label="HMS AI Assistant"
          aria-live="polite"
        >
          <header className="hms-chat-header">
            <span className="hms-chat-avatar"><Bot size={20} /></span>
            <div className="hms-chat-title">
              <strong>HMS AI Assistant</strong>
              <span><i /> HMS guidance · demo data clearly marked</span>
            </div>
            <div className="hms-chat-header-actions">
              <button type="button" className="hms-icon-button" onClick={clearConversation} aria-label="Clear conversation" title="Clear conversation">
                <RotateCcw size={16} />
              </button>
              <button type="button" className="hms-icon-button" onClick={() => setMinimized((value) => !value)} aria-label={minimized ? "Restore chat" : "Minimize chat"}>
                <Minus size={18} />
              </button>
              <button type="button" className="hms-icon-button" onClick={() => { setOpen(false); setMinimized(false); }} aria-label="Close chat">
                <X size={18} />
              </button>
            </div>
          </header>

          {!minimized && (
            <>
              <div className="hms-chat-messages" role="log" aria-label="Conversation">
                <div className="hms-chat-day">HMS CARE ASSISTANT</div>
                {messages.map((message, index) => (
                  <ChatMessage
                    key={`${index}-${message.role}`}
                    message={message}
                    loading={loading}
                    onAction={handleMessageAction}
                  />
                ))}
                {messages.length === 1 && (
                  <div className="hms-chat-suggestions">
                    <span>Try asking</span>
                    {suggestions.map((suggestion) => (
                      <button type="button" key={suggestion} onClick={() => sendMessage(suggestion)} disabled={loading}>
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                {loading && (
                  <div className="hms-chat-message-row assistant" aria-label="Assistant is responding">
                    <span className="hms-message-avatar"><Sparkles size={13} /></span>
                    <div className="hms-chat-bubble hms-typing-indicator"><i /><i /><i /><span className="hms-visually-hidden">Assistant is typing</span></div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              <form className="hms-chat-composer" onSubmit={handleSubmit}>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Ask about using HMS..."
                  aria-label="Message the HMS AI Assistant"
                  maxLength={2000}
                  disabled={loading}
                />
                <button type="submit" aria-label="Send message" disabled={!draft.trim() || loading}>
                  <Send size={17} />
                </button>
              </form>
              <p className="hms-chat-disclaimer">Sample hospital details are fictional. This assistant has no access to live patient or appointment records.</p>
            </>
          )}
        </section>
      )}

      <button
        className={`hms-chat-launcher${open ? " is-hidden" : ""}`}
        type="button"
        onClick={() => {
          window.dispatchEvent(new Event("hms:close-settings"));
          setOpen(true);
          setMinimized(false);
        }}
        aria-label="Ask HMS AI"
        title="Ask HMS AI"
      >
        <MessageCircle size={23} />
        <span className="hms-chat-tooltip">Ask HMS AI</span>
      </button>
    </div>
  );
}
