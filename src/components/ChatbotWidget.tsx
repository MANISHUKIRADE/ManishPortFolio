import { MessageCircle, X, Send } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import TypewriterText from "./ui/TypewriterText";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useScrollLock } from "../hooks/useScrollLock";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isError?: boolean;
}

const quickPrompts = [
  "Tell me about your production RAG systems and Kyara",
  "What compliance certifications have you led?",
  "Describe your AWS to Azure migration",
  "What Generative AI and LangChain experience do you have?",
];

// Helper function to remove reasoning/thinking tags from content
const removeReasoningTags = (content: string): string => {
  if (!content) return "";

  let cleaned = content
    // Remove complete reasoning tags
    .replace(/<think>[\s\S]*?<\/redacted_reasoning>/gi, "")
    .replace(/<thinking>[\s\S]*?<\/thinking>/gi, "")
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    // Remove partial tags (in case streaming breaks them)
    .replace(/<think>[\s\S]*$/gi, "")
    .replace(/<thinking>[\s\S]*$/gi, "")
    .replace(/<reasoning>[\s\S]*$/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    // Remove data: JSON patterns that might contain reasoning
    .replace(
      /data:\s*\{[^}]*"content":"[^"]*redacted_reasoning[^"]*"\}[^\n]*/gi,
      "",
    )
    // Remove [DONE] markers
    .replace(/\[DONE\]/gi, "")
    // Remove empty JSON objects
    .replace(/data:\s*\{\s*"content"\s*:\s*""\s*\}/gi, "")
    .replace(/data:\s*\{\s*\}/gi, "");

  return cleaned.trim();
};

// Where the chat proxy lives. Empty means same origin (the Vite dev proxy).
const CHAT_API_URL = (
  (import.meta.env.VITE_CHAT_API_URL as string | undefined) ?? ""
).replace(/\/$/, "");
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_MESSAGES = 20;
const GENERIC_ERROR =
  "Sorry, the assistant is unavailable right now. Please try again in a little while.";

const INITIAL_GREETING =
  "Hi! I'm Manish's AI assistant. Ask me about his production RAG systems, Generative AI work, cloud migrations, or compliance certifications. What would you like to know?";

const ChatbotWidget = ({
  isOpen,
  onToggle,
  hideLauncher = false,
}: {
  isOpen: boolean;
  onToggle: () => void;
  /** Set when another control (the dock) opens the assistant. */
  hideLauncher?: boolean;
}) => {
  useScrollLock(isOpen);
  const reducedMotion = usePrefersReducedMotion();
  const [greetingDone, setGreetingDone] = useState(reducedMotion);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: reducedMotion ? INITIAL_GREETING : "",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async (content: string) => {
    const text = content.trim();
    if (!text || isLoading) return;

    const showError = (errorText: string) => {
      setMessages((prev: Message[]) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.role === "assistant" && !last.content) {
          updated[updated.length - 1] = {
            ...last,
            content: errorText,
            isError: true,
          };
        } else {
          updated.push({
            id: (Date.now() + 2).toString(),
            role: "assistant",
            content: errorText,
            timestamp: new Date(),
            isError: true,
          });
        }
        return updated;
      });
    };

    if (text.length > MAX_MESSAGE_CHARS) {
      showError(
        `Please keep your message under ${MAX_MESSAGE_CHARS} characters.`,
      );
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    // Only real conversation turns go to the server: no greeting, no error notices.
    const outgoing = [...messages, userMessage]
      .filter((m) => m.id !== "1" && !m.isError && m.content.trim())
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev: Message[]) => [
      ...prev,
      userMessage,
      {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
      },
    ]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(`${CHAT_API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: outgoing }),
      });

      if (response.status === 429) {
        showError(
          "You've reached the message limit for now. Please try again later, or reach Manish through the contact section.",
        );
        return;
      }
      const reader = response.ok ? response.body?.getReader() : undefined;
      if (!reader) {
        showError(GENERIC_ERROR);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let received = false;

      const append = (chunk: string) => {
        received = true;
        setMessages((prev: Message[]) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === "assistant") {
            updated[updated.length - 1] = {
              ...last,
              content: last.content + chunk,
            };
          }
          return updated;
        });
      };

      let finished = false;
      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            finished = true;
            break;
          }
          try {
            const parsed = JSON.parse(data);
            if (typeof parsed.content === "string" && parsed.content) {
              append(parsed.content);
            }
          } catch {
            // Incomplete line; the rest arrives in the next chunk.
          }
        }
      }

      if (!received) showError(GENERIC_ERROR);
    } catch {
      showError(GENERIC_ERROR);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleQuickPrompt = (prompt: string) => {
    sendMessage(prompt);
  };

  return (
    <>
      {!isOpen && !hideLauncher && (
        <button
          className="chat-fab"
          type="button"
          onClick={onToggle}
          aria-label="Open the portfolio assistant"
        >
          <span className="chat-fab__icon" aria-hidden="true">
            <MessageCircle size={17} />
          </span>
          <span>Ask about my work</span>
        </button>
      )}

      {isOpen && (
        <section
          className="chat-panel glass"
          role="dialog"
          aria-label="Portfolio assistant"
        >
          <header className="chat-panel__head">
            <div>
              <strong>Portfolio assistant</strong>
              <span className="mono">AI · answers about Manish's work</span>
            </div>
            <button
              className="chat-close"
              type="button"
              onClick={onToggle}
              aria-label="Close the portfolio assistant"
            >
              <X size={18} aria-hidden />
            </button>
          </header>

          <div className="chat-log" aria-live="polite">
            {messages.map((message) => {
              const isGreeting = message.id === "1" && !greetingDone;
              const text =
                message.role === "assistant"
                  ? removeReasoningTags(message.content)
                  : message.content;
              return (
                <div
                  key={message.id}
                  className={`chat-msg ${message.role === "user" ? "chat-msg--user" : ""} ${message.isError ? "chat-msg--error" : ""}`}
                >
                  {isGreeting ? (
                    <TypewriterText
                      text={INITIAL_GREETING}
                      speed={28}
                      showCursor
                      onComplete={() => {
                        setGreetingDone(true);
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === "1" ? { ...m, content: INITIAL_GREETING } : m,
                          ),
                        );
                      }}
                    />
                  ) : text ? (
                    text
                  ) : (
                    <span className="chat-typing" aria-label="Assistant is replying">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {messages.length === 1 && (
            <div className="chat-prompts" aria-label="Suggested questions">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleQuickPrompt(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setInput(e.target.value)
              }
              placeholder="Ask about projects, stack, experience"
              aria-label="Your question"
              maxLength={1000}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send question"
            >
              <Send size={18} aria-hidden />
            </button>
          </form>
          <p className="chat-note">AI-generated answers can be wrong. Check the resume for details.</p>
        </section>
      )}
    </>
  );
};

export default ChatbotWidget;
