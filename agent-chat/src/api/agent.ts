// === Agent API Client ===
// Relative paths — Vite dev proxy forwards /api -> http://10.254.0.231:2026

const LANGGRAPH = "/api/langgraph";

import type { Thread, StreamRunRequest, ChatMessage } from "../types/agent";
import { normalizeMessage, getThinkingContent } from "../types/agent";

// --- Threads ---

export async function createThread(title?: string): Promise<Thread> {
  const res = await fetch(`${LANGGRAPH}/threads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      metadata: { source: "web", title },
    }),
  });
  if (!res.ok) throw new Error(`Create thread failed: ${res.status}`);
  return res.json();
}

export async function searchThreads(limit = 50, offset = 0): Promise<Thread[]> {
  const res = await fetch(`${LANGGRAPH}/threads/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      limit,
      offset,
      sort_by: "updated_at",
      sort_order: "desc",
      select: ["thread_id", "updated_at", "values"],
    }),
  });
  if (!res.ok) throw new Error(`Search threads failed: ${res.status}`);
  return res.json();
}

export async function getThreadState(
  threadId: string,
): Promise<{ messages: ChatMessage[]; title?: string }> {
  const res = await fetch(`${LANGGRAPH}/threads/${threadId}/state`);
  if (!res.ok) throw new Error(`Get state failed: ${res.status}`);
  const data = await res.json();
  const rawMessages: ChatMessage[] = data?.values?.messages ?? [];
  return {
    messages: rawMessages.map(normalizeMessage),
    title: data?.values?.title,
  };
}

// --- SSE Streaming ---

export interface StreamChunk {
  content: string;
  thinking: string;
}

export interface SSECallbacks {
  onMetadata?: (data: { run_id: string; attempt: number }) => void;
  onMessages?: (chunks: StreamChunk[]) => void;
  onValues?: (data: { messages: ChatMessage[]; title?: string }) => void;
  onCustom?: (data: Record<string, unknown>) => void;
  onEnd?: (finalContent?: string, finalThinking?: string) => void;
  onError?: (err: Error) => void;
}

function normalizeContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object") {
          const item = part as { text?: unknown; content?: unknown; type?: unknown };
          if (typeof item.text === "string") return item.text;
          if (typeof item.content === "string") return item.content;
        }
        return "";
      })
      .join("");
  }
  if (content && typeof content === "object") {
    const item = content as { text?: unknown; content?: unknown };
    if (typeof item.text === "string") return item.text;
    if (typeof item.content === "string") return item.content;
  }
  return "";
}

function extractTitle(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const candidate = (payload as { title?: unknown; values?: { title?: unknown } }).title ??
    (payload as { values?: { title?: unknown } }).values?.title;
  return typeof candidate === "string" ? candidate.trim() : "";
}

function isAssistantMessage(msg: ChatMessage): boolean {
  return (
    msg.role === "assistant" ||
    msg.type === "ai" ||
    msg.type === "AIMessageChunk"
  );
}

export function streamRun(
  threadId: string,
  content: string,
  callbacks: SSECallbacks,
): AbortController {
  const controller = new AbortController();

  const body: StreamRunRequest = {
    assistant_id: "lead_agent",
    input: {
      messages: [{ role: "user", content }],
    },
    config: {
      recursion_limit: 100,
      configurable: {
        thread_id: threadId,
        thinking_enabled: true,
        is_plan_mode: false,
      },
    },
    stream_mode: ["values", "messages-tuple", "custom"],
  };

  fetch(`${LANGGRAPH}/threads/${threadId}/runs/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: controller.signal,
  })
    .then(async (res) => {
      if (!res.ok || !res.body) {
        callbacks.onError?.(new Error(`Stream failed: ${res.status}`));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let hasAnswerContent = false;
      let hasStartedStreaming = false; // true after first messages/custom event (new run output)
      let didEnd = false;
      // Timeout: 300s for long MCP/skill calls, reset on each message
      let lastMessageTime = Date.now();
      const IDLE_TIMEOUT = 300_000; // 5 minutes

      const flushFrame = (eventName: string, dataLines: string[]) => {
        if (!eventName || dataLines.length === 0) return;

        const raw = dataLines.join("\n");
        let data: unknown;

        try {
          data = JSON.parse(raw);
        } catch {
          return;
        }

        switch (eventName) {
          case "metadata":
            callbacks.onMetadata?.(data as { run_id: string; attempt: number });
            return;

          case "update":
          case "updates": {
            const title = extractTitle(data);
            const messages = (data as { messages?: ChatMessage[] }).messages;
            if (title || Array.isArray(messages)) {
              callbacks.onValues?.({
                messages: Array.isArray(messages) ? messages.map(normalizeMessage) : [],
                title: title || undefined,
              });
            }
            return;
          }

          case "messages":
          case "messages/partial":
          case "messages-tuple": {
            if (!Array.isArray(data)) return;

            const chunks: StreamChunk[] = [];
            for (const d of data) {
              if (!d || typeof d !== "object") continue;

              const msg = d as ChatMessage;
              if (isAssistantMessage(msg)) {
                const c = normalizeContent(msg.content);
                if (c.trim()) {
                  console.warn(
                    "[SSE messages] got answer content:",
                    c.slice(0, 80),
                  );
                  hasAnswerContent = true;
                }
                chunks.push({
                  content: c,
                  thinking: getThinkingContent(msg),
                });
              } else if (msg.type === "tool") {
                hasStartedStreaming = true;
              }
            }

            if (chunks.length > 0) {
              hasStartedStreaming = true;
              callbacks.onMessages?.(chunks);
            }
            return;
          }

          case "messages/metadata":
            return;

          case "values": {
            const payload = data as { messages?: ChatMessage[]; title?: string };
            const msgs: ChatMessage[] = Array.isArray(payload.messages) ? payload.messages : [];
            const title = typeof payload.title === "string" ? payload.title.trim() : "";

            if (msgs.length > 0 || title) {
              callbacks.onValues?.({
                messages: msgs.map(normalizeMessage),
                title: title || undefined,
              });
            }

            const lastAi = [...msgs].reverse().find(isAssistantMessage);
            const finalContent = lastAi ? normalizeContent(lastAi.content) : "";
            const finalThinking = lastAi ? getThinkingContent(lastAi) : undefined;
            console.warn("[SSE values]", {
              hasAnswerContent,
              hasStartedStreaming,
              finalContent: finalContent?.slice(0, 100),
              finalThinking: finalThinking?.slice(0, 100),
              willEnd: !!finalContent,
            });

            if (finalContent) {
              console.warn("[SSE values] calling onEnd", {
                finalContent: finalContent.slice(0, 100),
              });
              callbacks.onEnd?.(finalContent, finalThinking);
              didEnd = true;
              hasAnswerContent = false;
              hasStartedStreaming = false;
            } else if (hasAnswerContent || hasStartedStreaming) {
              console.warn("[SSE values] NOT ending - no content yet");
            }
            return;
          }

          case "custom":
            hasStartedStreaming = true;
            callbacks.onCustom?.(data as Record<string, unknown>);
            return;

          case "end":
            callbacks.onEnd?.();
            didEnd = true;
            hasAnswerContent = false;
            hasStartedStreaming = false;
            return;
        }
      };

      let currentEvent = "";
      let currentDataLines: string[] = [];

      const flushBufferedFrame = () => {
        flushFrame(currentEvent, currentDataLines);
        currentEvent = "";
        currentDataLines = [];
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.length > 0) {
            const tailLines = buffer.split("\n");
            buffer = "";
            for (const line of tailLines) {
              if (line === "") {
                flushBufferedFrame();
                continue;
              }

              if (line.startsWith("event:")) {
                flushBufferedFrame();
                currentEvent = line.slice(6).trim();
                continue;
              }

              if (line.startsWith("data:")) {
                currentDataLines.push(line.slice(5).replace(/^ /, ""));
              }
            }
            flushBufferedFrame();
          }

          if (!didEnd) {
            callbacks.onEnd?.();
          }
          break;
        }

        // Idle timeout check
        if (Date.now() - lastMessageTime > IDLE_TIMEOUT) {
          callbacks.onError?.(
            new Error("Stream timeout: no data for 5 minutes"),
          );
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        lastMessageTime = Date.now();

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line === "") {
            flushBufferedFrame();
            continue;
          }

          if (line.startsWith("event:")) {
            flushBufferedFrame();
            currentEvent = line.slice(6).trim();
            continue;
          }

          if (line.startsWith("data:")) {
            currentDataLines.push(line.slice(5).replace(/^ /, ""));
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== "AbortError") {
        callbacks.onError?.(err);
      }
    });

  return controller;
}
