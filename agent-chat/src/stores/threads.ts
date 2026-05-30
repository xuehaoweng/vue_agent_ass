// === Thread/Session Store ===

import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { Thread } from "../types/agent";
import {
  getAgentChatAdapter,
} from "../widget/adapter";
import { useChatStore } from "./chat";

export const useThreadStore = defineStore("threads", () => {
  const threads = ref<Thread[]>([]);
  const activeThreadId = ref<string | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const activeThread = computed(() =>
    threads.value.find((t) => t.thread_id === activeThreadId.value),
  );

  const sortedThreads = computed(() =>
    [...threads.value].sort(
      (a, b) =>
        new Date(b.updated_at ?? b.created_at).getTime() -
        new Date(a.updated_at ?? a.created_at).getTime(),
    ),
  );

  async function loadThreads() {
    loading.value = true;
    error.value = null;
    try {
      const adapter = getAgentChatAdapter();
      const freshThreads = await adapter.searchThreads(50, 0);
      const existingById = new Map(
        threads.value.map((thread) => [thread.thread_id, thread]),
      );

      const mergedThreads = freshThreads.map((thread) => {
        const existing = existingById.get(thread.thread_id);
        const mergedTitle =
          thread.title?.trim() ||
          thread.values?.title?.trim() ||
          existing?.title?.trim() ||
          existing?.values?.title?.trim() ||
          "";

        return {
          ...existing,
          ...thread,
          title: mergedTitle || undefined,
          values: {
            ...(existing?.values || {}),
            ...(thread.values || {}),
            ...(mergedTitle ? { title: mergedTitle } : {}),
          },
        } as Thread;
      });

      for (const existing of threads.value) {
        if (freshThreads.some((thread) => thread.thread_id === existing.thread_id)) {
          continue;
        }
        mergedThreads.push(existing);
      }

      threads.value = mergedThreads;
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Failed to load threads";
    } finally {
      loading.value = false;
    }
  }

  function updateThreadTitle(threadId: string, title: string) {
    const nextTitle = title.trim();
    if (!nextTitle) return;

    const thread = threads.value.find((t) => t.thread_id === threadId);
    if (thread) {
      thread.title = nextTitle;
      thread.values = {
        ...(thread.values || {}),
        title: nextTitle,
      };
      return;
    }

    threads.value = [
      {
        thread_id: threadId,
        created_at: String(Date.now() / 1000),
        title: nextTitle,
        values: { title: nextTitle },
      } as Thread,
      ...threads.value,
    ];
  }

  async function newThread(): Promise<string> {
    const thread = await getAgentChatAdapter().createThread();
    threads.value.unshift(thread);
    activeThreadId.value = thread.thread_id;
    const chat = useChatStore();
    chat.reset();
    return thread.thread_id;
  }

  async function selectThread(threadId: string) {
    activeThreadId.value = threadId;
    const chat = useChatStore();
    chat.reset();
    chat.isLoadingHistory = true;
    try {
      const state = await getAgentChatAdapter().getThreadState(threadId);
      chat.messages = state.messages ?? [];
      const stateTitle = state.title?.trim() || "";
      chat.threadTitle = stateTitle;
      if (stateTitle) {
        updateThreadTitle(threadId, stateTitle);
      }
    } catch {
      // Proceed with empty messages
    } finally {
      chat.isLoadingHistory = false;
    }
  }

  function removeThread(threadId: string) {
    threads.value = threads.value.filter((t) => t.thread_id !== threadId);
    if (activeThreadId.value === threadId) {
      activeThreadId.value = null;
      useChatStore().reset();
    }
  }

  return {
    threads,
    activeThreadId,
    loading,
    error,
    activeThread,
    sortedThreads,
    loadThreads,
    updateThreadTitle,
    newThread,
    selectThread,
    removeThread,
  };
});
