import { useEffect, useRef, useState } from "react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import TextField from "../components/ui/TextField";
import { askLibrary, getChatHistory } from "../services/chatService";

export default function ChatPage() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [filters, setFilters] = useState({
    department: "",
    semester: "",
    resourceType: "",
  });
  const [busy, setBusy] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [historyReload, setHistoryReload] = useState(0);
  const conversationRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setHistoryError("");

    async function loadHistory() {
      try {
        const history = await getChatHistory();
        if (!active) return;

        setMessages(
          history.slice().reverse().flatMap((entry) => [
            { id: `question-${entry.id}`, role: "user", text: entry.question },
            {
              id: `answer-${entry.id}`,
              role: "assistant",
              text: entry.answer,
              sources: entry.sources || [],
            },
          ]),
        );
      } catch (err) {
        if (active) setHistoryError(err.message || "Unable to load chat history.");
      } finally {
        if (active) setLoadingHistory(false);
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, [historyReload]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, busy]);

  function changeFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!question.trim() || busy) return;

    const text = question.trim();
    setQuestion("");
    setError("");
    setBusy(true);
    setMessages((current) => [
      ...current,
      { id: `question-${Date.now()}`, role: "user", text },
    ]);

    try {
      const result = await askLibrary(text, filters);
      setMessages((current) => [
        ...current,
        {
          id: `answer-${Date.now()}`,
          role: "assistant",
          text: result.answer,
          sources: result.sources || [],
        },
      ]);
    } catch (err) {
      setError(err.message || "Unable to answer this question.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="chat-page mx-auto flex max-w-6xl flex-col gap-4">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">
          AI librarian
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-libra-green-dark">Ask LibraChat</h1>
      </header>

      <Card className="grid gap-3 p-4 md:grid-cols-3">
        <TextField
          id="chat-department"
          label="Department"
          value={filters.department}
          onChange={(event) => changeFilter("department", event.target.value)}
          placeholder="Optional"
        />
        <TextField
          id="chat-semester"
          label="Semester"
          value={filters.semester}
          onChange={(event) => changeFilter("semester", event.target.value)}
          placeholder="Optional"
        />
        <TextField
          id="chat-resource-type"
          label="Resource type"
          value={filters.resourceType}
          onChange={(event) => changeFilter("resourceType", event.target.value)}
          placeholder="guide, syllabus..."
        />
      </Card>

      {historyError && (
        <ErrorState
          message={historyError}
          onRetry={() => setHistoryReload((value) => value + 1)}
        />
      )}
      {error && <Alert>{error}</Alert>}

      <div
        ref={conversationRef}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-2"
        aria-live="polite"
      >
        {loadingHistory && <LoadingState label="Loading chat history…" />}
        {!loadingHistory && !historyError && messages.length === 0 && (
          <EmptyState
            title="Start a library question"
            description="LibraChat answers from uploaded college-library materials and may cite source titles and excerpts."
            className="max-w-xl"
          />
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[85%] rounded-2xl border px-4 py-3 ${
              message.role === "user"
                ? "self-end border-libra-green bg-libra-green text-white"
                : "self-start border-[#dde4da] bg-white"
            }`}
          >
            <p className="whitespace-pre-wrap leading-7">{message.text}</p>
            {message.sources?.length > 0 && (
              <div className="mt-3 border-t border-[#dde4da] pt-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6d7c72]">
                  Sources
                </p>
                <div className="mt-2 grid gap-2">
                  {message.sources.map((source, index) => (
                    <details key={`${source.title}-${index}`} className="rounded-lg bg-[#f4f6ef] px-3 py-2">
                      <summary className="cursor-pointer text-sm font-bold text-libra-green-dark">
                        {source.title} · {source.type}
                      </summary>
                      <p className="mt-2 text-sm leading-6 text-[#536158]">{source.chunk}</p>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </article>
        ))}
        {busy && (
          <article className="max-w-[85%] self-start rounded-2xl border border-[#dde4da] bg-white px-4 py-3">
            <LoadingState label="Searching library materials…" compact />
          </article>
        )}
      </div>

      <form onSubmit={submit} className="grid grid-cols-[1fr_auto] gap-3">
        <TextField
          id="chat-question"
          label="Your question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={4000}
          placeholder="Ask about books, syllabi, or resources…"
          required
        />
        <div className="flex items-end">
          <Button type="submit" disabled={busy || !question.trim()}>
            {busy ? "Sending…" : "Send"}
          </Button>
        </div>
      </form>
    </section>
  );
}
