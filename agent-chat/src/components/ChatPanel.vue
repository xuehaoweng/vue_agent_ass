<template>
  <div class="chat-panel">
    <!-- Header -->
    <header class="chat-header">
      <div class="header-left">
        <span v-if="threadStore.activeThreadId" class="thread-badge">
          {{ currentThreadLabel }}
        </span>
        <span v-else class="thread-badge placeholder">No Thread</span>
      </div>
      <div class="header-right">
        <span v-if="chatStore.isStreaming" class="streaming-indicator">
          <span class="pulse" />
          {{ chatStore.streamStatus || (chatStore.streamThinking && !chatStore.streamContent ? 'Thinking' : 'Streaming') }}
        </span>
      </div>
    </header>

    <!-- Messages -->
    <div class="messages-area" ref="messagesRef">
      <div v-if="!threadStore.activeThreadId" class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 48 48" fill="none" stroke="#d1d5db" stroke-width="1.5" width="48" height="48">
            <rect x="8" y="8" width="32" height="32" rx="8"/>
            <path d="M16 20h16M16 26h12"/>
          </svg>
        </div>
        <div class="empty-title">Select a session</div>
        <div class="empty-sub">Choose an existing session from the sidebar or create a new one</div>
      </div>

      <div v-else-if="chatStore.isLoadingHistory" class="empty-state">
        <div class="spinner-lg" />
        <div class="empty-title">Loading messages...</div>
      </div>

      <div v-else-if="messages.length === 0 && !chatStore.isStreaming" class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 48 48" fill="none" stroke="#d1d5db" stroke-width="1.5" width="48" height="48">
            <circle cx="24" cy="24" r="16"/>
            <path d="M24 16v8l5 5"/>
          </svg>
        </div>
        <div class="empty-title">Start a conversation</div>
        <div class="empty-sub">Send a message to begin chatting with the agent</div>
      </div>

      <template v-else>
        <MessageItem
          v-for="(msg, i) in messages"
          :key="msg.id || `${msg.role || 'msg'}-${i}-${msg.content?.slice(0, 24) || ''}`"
          :message="msg"
        />

        <!-- Streaming thinking -->
        <div v-if="chatStore.isStreaming && chatStore.streamThinking && !chatStore.streamContent" class="message-row assistant">
          <div class="msg-bubble stream-thinking">
            <div class="thinking-label">Thinking</div>
            <div class="thinking-text">{{ chatStore.streamThinking }}</div>
            <span class="cursor-blink" />
          </div>
        </div>

        <!-- Streaming answer -->
        <div v-if="chatStore.isStreaming && chatStore.streamContent" class="message-row assistant">
          <div class="msg-bubble stream">
            <div class="msg-content">{{ chatStore.streamContent }}</div>
            <span class="cursor-blink" />
          </div>
        </div>

        <!-- Waiting for first token -->
        <div v-if="chatStore.isStreaming && !chatStore.streamContent && !chatStore.streamThinking" class="message-row assistant">
          <div class="msg-bubble thinking">
            <span>Thinking</span>
            <span class="dot-pulse">...</span>
          </div>
        </div>
      </template>

      <div v-if="chatStore.error" class="error-bar">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
          <circle cx="8" cy="8" r="7"/>
          <path d="M8 5v4M8 11v1"/>
        </svg>
        {{ chatStore.error }}
      </div>
    </div>

    <!-- Input -->
    <div class="input-area">
      <ChatInput
        :disabled="!threadStore.activeThreadId || chatStore.isStreaming"
        :is-streaming="chatStore.isStreaming"
        @send="handleSend"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useThreadStore } from '../stores/threads'
import { useChatStore } from '../stores/chat'
import MessageItem from './MessageItem.vue'
import ChatInput from './ChatInput.vue'

const threadStore = useThreadStore()
const chatStore = useChatStore()
const messagesRef = ref<HTMLElement | null>(null)

const messages = computed(() => chatStore.messages)
const currentThreadLabel = computed(() => {
  const active = threadStore.activeThread
  return (
    active?.values?.title ||
    active?.title ||
    chatStore.threadTitle ||
    `#${threadStore.activeThreadId?.slice(0, 8)}`
  )
})

let scrollRaf: number | null = null
function scheduleScroll() {
  if (scrollRaf !== null) return
  scrollRaf = requestAnimationFrame(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
    scrollRaf = null
  })
}

watch(() => chatStore.messages.length, () => scheduleScroll())
watch(() => chatStore.streamContent, () => scheduleScroll())

function handleSend(text: string) {
  if (!threadStore.activeThreadId) return
  chatStore.sendMessage(threadStore.activeThreadId, text)
}

function handleCancel() {
  chatStore.cancelStream()
}
</script>

<style scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.56)),
    transparent;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(14px);
  min-height: 52px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  overflow: hidden;
}

.thread-badge {
  font-size: 13px;
  font-weight: 600;
  color: #172033;
  padding: 6px 12px;
  background: rgba(32, 58, 122, 0.08);
  border: 1px solid rgba(32, 58, 122, 0.12);
  border-radius: 999px;
  white-space: nowrap;
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.thread-badge.placeholder {
  color: #64748b;
  background: rgba(148, 163, 184, 0.08);
  border-color: rgba(148, 163, 184, 0.12);
}

.streaming-indicator {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 500;
  color: #203a7a;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(32, 58, 122, 0.14);
  background: rgba(32, 58, 122, 0.06);
}

.pulse {
  width: 7px;
  height: 7px;
  background: #203a7a;
  border-radius: 50%;
  animation: pulse 0.9s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.75); }
}

.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 22px 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  scroll-behavior: smooth;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #9ca3af;
}

.empty-icon {
  margin-bottom: 8px;
  opacity: 0.5;
}

.empty-title {
  font-size: 15px;
  font-weight: 700;
  color: #172033;
}

.empty-sub {
  font-size: 13px;
  color: #64748b;
}

.spinner-lg {
  width: 28px;
  height: 28px;
  border: 3px solid rgba(148, 163, 184, 0.22);
  border-top-color: #203a7a;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.message-row {
  display: flex;
  max-width: 76%;
}

.message-row.assistant {
  align-self: flex-start;
}

.message-row.user {
  align-self: flex-end;
}

.msg-bubble.stream {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 16px;
  padding: 14px 18px;
  font-size: 14px;
  line-height: 1.75;
  color: #172033;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  display: flex;
  gap: 2px;
}

.msg-bubble.thinking {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 16px;
  padding: 12px 18px;
  font-size: 13px;
  color: #64748b;
  display: flex;
  gap: 2px;
}

.msg-bubble.stream-thinking {
  background: rgba(248, 250, 252, 0.95);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-left: 3px solid rgba(32, 58, 122, 0.35);
  border-radius: 0 16px 16px 0;
  padding: 12px 16px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
  white-space: pre-wrap;
  word-break: break-word;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.thinking-label {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.thinking-text {
  font-size: 13px;
  color: #475569;
}

.stream-thinking-done {
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: #22c55e;
  letter-spacing: 0.5px;
}

.dot-pulse {
  animation: dots 1.2s steps(4, end) infinite;
}

@keyframes dots {
  0% { opacity: 0; }
  33% { opacity: 1; }
  66% { opacity: 0; }
}

.cursor-blink {
  width: 2px;
  height: 16px;
  background: #203a7a;
  border-radius: 1px;
  flex-shrink: 0;
  align-self: flex-end;
  margin-bottom: 2px;
  animation: blink 0.7s step-end infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

.error-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(254, 242, 242, 0.92);
  border: 1px solid rgba(248, 113, 113, 0.2);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 13px;
  color: #dc2626;
}

.input-area {
  padding: 16px 24px 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.72));
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

@media (max-width: 900px) {
  .messages-area {
    padding: 18px 18px 14px;
  }

  .chat-header {
    padding-left: 18px;
    padding-right: 18px;
  }

  .input-area {
    padding-left: 18px;
    padding-right: 18px;
  }
}

@media (max-width: 640px) {
  .message-row {
    max-width: 92%;
  }

  .messages-area {
    gap: 12px;
    padding: 16px 14px 12px;
  }

  .chat-header {
    padding: 14px;
  }

  .thread-badge {
    max-width: 200px;
    font-size: 12px;
  }

  .input-area {
    padding: 12px 14px 14px;
  }
}
</style>
