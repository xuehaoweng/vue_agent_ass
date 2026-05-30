// === Chat Store ===

import { defineStore } from "pinia";
import { ref } from "vue";
import type { ChatMessage } from "../types/agent";
import { getAgentChatAdapter } from "../widget/adapter";
import { useThreadStore } from "./threads";

export const useChatStore = defineStore("chat", () => {
  const messages = ref<ChatMessage[]>([]);
  const isStreaming = ref(false);
  const isLoadingHistory = ref(false);
  const streamContent = ref("");
  const streamThinking = ref("");
  const streamStatus = ref("");
  const threadTitle = ref("");
  const error = ref<string | null>(null);

  let abortController: AbortController | null = null;

  function getLastAssistantMessage() {
    return [...messages.value]
      .reverse()
      .find((msg) => msg.role === "assistant" || msg.type === "ai");
  }

  function appendAssistantMessage(
    content: string,
    thinking?: string,
  ): boolean {
    const text = content.trim();
    if (!text) return false;

    const last = getLastAssistantMessage();
    const lastContent = last?.content?.trim() || "";
    const lastThinking = last?.thinking?.trim() || "";
    const nextThinking = thinking?.trim() || "";

    if (lastContent === text && lastThinking === nextThinking) {
      return false;
    }

    messages.value.push({
      role: "assistant",
      content: text,
      thinking: nextThinking || undefined,
    });
    return true;
  }

  function reset() {
    messages.value = [];
    streamContent.value = "";
    streamThinking.value = "";
    streamStatus.value = "";
    threadTitle.value = "";
    error.value = null;
  }

  async function sendMessage(threadId: string, content: string): Promise<void> {
    const threadStore = useThreadStore();
    const adapter = getAgentChatAdapter();
    // Add user message immediately
    messages.value.push({ role: "user", content });
    isStreaming.value = true;
    streamContent.value = "";
    error.value = null;

    let accumulatedContent = "";
    let accumulatedThinking = "";

    abortController = adapter.streamRun(threadId, content, {
      onMessages(chunks) {
        for (const ch of chunks) {
          if (ch.thinking) {
            if (ch.thinking.startsWith(accumulatedThinking)) {
              accumulatedThinking = ch.thinking; // accumulated
            } else {
              accumulatedThinking += ch.thinking; // delta
            }
            streamThinking.value = accumulatedThinking;
          }
          if (ch.content) {
            if (ch.content.startsWith(accumulatedContent)) {
              accumulatedContent = ch.content; // accumulated
            } else {
              accumulatedContent += ch.content; // delta
            }
            streamContent.value = accumulatedContent;
          }
        }
      },
      onValues(data) {
        if (data.title) {
          const nextTitle = data.title.trim();
          if (!nextTitle) return;
          threadTitle.value = nextTitle;
          threadStore.updateThreadTitle(threadId, nextTitle);
        }
      },
      onCustom(data) {
        // Show tool/skill execution status
        if (data.type === "task_running") {
          streamStatus.value = `Executing: ${data.task_id || "tool"}...`;
        } else if (data.type === "task_complete") {
          streamStatus.value = "";
        }
      },
      async onEnd(finalContent, finalThinking) {
        console.warn("[chat.onEnd]", {
          isStreaming: isStreaming.value,
          finalContent: finalContent?.slice(0, 100),
          finalThinking: finalThinking?.slice(0, 100),
          accContent: accumulatedContent.slice(0, 100),
          accThinking: accumulatedThinking.slice(0, 100),
        });
        if (!isStreaming.value) {
          console.warn("[chat.onEnd] SKIP - not streaming");
          return;
        }
        const content = finalContent || accumulatedContent;
        const thinking = finalThinking || accumulatedThinking;
        console.warn("[chat.onEnd] resolved", {
          content: content?.slice(0, 100),
          thinking: thinking?.slice(0, 100),
        });

        if (content) {
          console.warn("[chat.onEnd] PUSHING message");
          appendAssistantMessage(content, thinking);
        }

        await threadStore.loadThreads();
        streamContent.value = "";
        streamThinking.value = "";
        streamStatus.value = "";
        isStreaming.value = false;
        abortController = null;
      },
      onError(err) {
        error.value = err.message;
        isStreaming.value = false;
        streamContent.value = "";
        abortController = null;
      },
    });
  }

  function cancelStream() {
    abortController?.abort();
    isStreaming.value = false;
    streamContent.value = "";
    abortController = null;
  }

  return {
    messages,
    isStreaming,
    isLoadingHistory,
    streamContent,
    streamThinking,
    streamStatus,
    threadTitle,
    error,
    sendMessage,
    cancelStream,
    reset,
  };
});
