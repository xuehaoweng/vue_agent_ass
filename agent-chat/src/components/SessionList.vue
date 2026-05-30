<template>
  <aside class="session-sidebar">
    <div class="sidebar-header">
      <div class="brand">
        <svg class="brand-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
        <span class="brand-text">DeerFlow</span>
      </div>
      <button class="new-chat-btn" @click="handleNewChat" :disabled="chatStore.isStreaming">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
          <path d="M8 3v10M3 8h10"/>
        </svg>
        <span>New Session</span>
      </button>
    </div>

    <div class="session-list">
      <div v-if="threadStore.loading" class="list-status">
        <span class="spinner" />
        Loading...
      </div>
      <div v-else-if="threadStore.error" class="list-status error">{{ threadStore.error }}</div>
      <div v-else-if="threadStore.sortedThreads.length === 0" class="list-status muted">
        No sessions yet
      </div>

      <button
        v-for="thread in threadStore.sortedThreads"
        :key="thread.thread_id"
        class="session-item"
        :class="{ active: thread.thread_id === threadStore.activeThreadId }"
        @click="handleSelectThread(thread.thread_id)"
      >
        <span class="session-accent" aria-hidden="true" />
        <div class="session-info">
          <span class="session-title">{{ thread.values?.title || thread.title || thread.thread_id.slice(0, 8) }}</span>
          <span class="session-meta">
            {{ formatDate(thread.updated_at ?? thread.created_at) }}
          </span>
        </div>
      </button>
    </div>

    <div class="sidebar-footer">
      <div class="status-dot" :class="{ connected: !threadStore.error }" />
      <span>{{ threadStore.error ? 'Disconnected' : 'Connected' }}</span>
      <span class="api-label">API :2026</span>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useThreadStore } from '../stores/threads'
import { useChatStore } from '../stores/chat'

const threadStore = useThreadStore()
const chatStore = useChatStore()

function formatDate(d: string) {
  const ms = parseDateValue(d)
  const date = new Date(ms)
  if (isNaN(date.getTime())) return d
  const y = date.getFullYear()
  const M = String(date.getMonth() + 1).padStart(2, '0')
  const D = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${y}-${M}-${D} ${h}:${m}:${s}`
}

function parseDateValue(value: string) {
  if (!value) return NaN
  if (value.includes('T') || value.includes('-')) {
    return Date.parse(value)
  }

  const seconds = Number.parseFloat(value)
  if (!Number.isNaN(seconds)) {
    return seconds * 1000
  }

  return Date.parse(value)
}

async function handleNewChat() {
  await threadStore.newThread()
}

function handleSelectThread(threadId: string) {
  threadStore.selectThread(threadId)
}
</script>

<style scoped>
.session-sidebar {
  width: 260px;
  min-width: 260px;
  height: 100%;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.06);
  display: flex;
  flex-direction: column;
  user-select: none;
  overflow: hidden;
}

.sidebar-header {
  padding: 20px 16px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  background: linear-gradient(180deg, rgba(248, 250, 252, 0.95), rgba(255, 255, 255, 0.7));
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.brand-logo {
  width: 22px;
  height: 22px;
  color: #203a7a;
  flex-shrink: 0;
}

.brand-text {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: #172033;
}

.new-chat-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 14px;
  background: linear-gradient(180deg, #203a7a, #1a3168);
  border: 1px solid rgba(32, 58, 122, 0.22);
  border-radius: 12px;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, box-shadow 0.15s ease;
}

.new-chat-btn:hover:not(:disabled) {
  background: linear-gradient(180deg, #274486, #1f386f);
  box-shadow: 0 8px 18px rgba(32, 58, 122, 0.18);
}

.new-chat-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 12px;
}

.list-status {
  padding: 32px 12px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.list-status.error {
  color: #ef4444;
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid #e5e7eb;
  border-top-color: #5b6af0;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.session-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 14px;
  color: #334155;
  font-family: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease, transform 0.14s ease, box-shadow 0.14s ease;
  margin-bottom: 2px;
}

.session-item:hover {
  background: rgba(255, 255, 255, 0.95);
  border-color: rgba(148, 163, 184, 0.18);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  transform: translateY(-1px);
}

.session-item.active {
  background: linear-gradient(180deg, rgba(32, 58, 122, 0.10), rgba(32, 58, 122, 0.05));
  border-color: rgba(32, 58, 122, 0.16);
  color: #172033;
  box-shadow: inset 0 0 0 1px rgba(32, 58, 122, 0.04);
}

.session-accent {
  width: 3px;
  height: 28px;
  border-radius: 999px;
  background: transparent;
  flex-shrink: 0;
}

.session-item.active .session-accent {
  background: linear-gradient(180deg, #203a7a, #4e63d1);
}

.session-info {
  overflow: hidden;
  flex: 1;
}

.session-title {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
  font-size: 13px;
  letter-spacing: -0.01em;
}

.session-meta {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-top: 4px;
}

.sidebar-footer {
  padding: 12px 16px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(248, 250, 252, 0.72);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: #64748b;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ef4444;
}

.status-dot.connected {
  background: #22c55e;
}

.api-label {
  margin-left: auto;
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 10px;
  color: #94a3b8;
}

@media (max-width: 900px) {
  .session-sidebar {
    width: 240px;
    min-width: 240px;
  }
}

@media (max-width: 640px) {
  .session-sidebar {
    width: 220px;
    min-width: 220px;
    border-radius: 16px;
  }

  .sidebar-header,
  .sidebar-footer {
    padding-left: 12px;
    padding-right: 12px;
  }

  .session-list {
    padding-left: 8px;
    padding-right: 8px;
  }
}
</style>
