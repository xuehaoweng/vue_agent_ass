<template>
  <div class="message-row" :class="message.role">
    <div class="msg-avatar" :class="message.role">
      <svg v-if="message.role === 'assistant'" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16">
        <path d="M8 2C4.7 2 2 4 2 7c0 1.5.7 2.8 2 3.7V14l3.2-2.2c.3.1.5.2.8.2 3.3 0 6-2 6-5s-2.7-5-6-5z"/>
      </svg>
      <svg v-else viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16">
        <circle cx="8" cy="5" r="3"/>
        <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5"/>
      </svg>
    </div>
    <div class="msg-body">
      <span class="msg-role">{{ message.role === 'user' ? 'You' : 'Agent' }}</span>

      <!-- Thinking section (collapsible) -->
      <div
        v-if="message.role === 'assistant' && message.thinking"
        class="thinking-section"
      >
        <button class="thinking-toggle" @click="thinkingOpen = !thinkingOpen">
          <svg
            viewBox="0 0 12 12"
            fill="currentColor"
            width="10" height="10"
            :class="{ rotated: thinkingOpen }"
          >
            <path d="M4 2l4 4-4 4"/>
          </svg>
          <span>Thinking</span>
        </button>
        <div v-if="thinkingOpen" class="thinking-content">
          {{ message.thinking }}
        </div>
      </div>

      <div class="msg-bubble" :class="message.role">
        <div class="msg-content markdown-body" v-html="renderedContent" @click="handleMarkdownClick"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChatMessage } from '../types/agent'
import { renderMarkdown } from '../utils/markdown'

const props = defineProps<{
  message: ChatMessage
}>()

const thinkingOpen = ref(false)
const renderedContent = computed(() => renderMarkdown(props.message.content || ''))

async function handleMarkdownClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  const button = target?.closest('button') as HTMLButtonElement | null
  if (!button) return

  const modeButton = button.closest('.code-toolbar')?.querySelector('.mode-btn') as HTMLButtonElement | null
  const collapseButton = button.closest('.code-toolbar')?.querySelector('.collapse-btn') as HTMLButtonElement | null
  const codeBlock = button.closest('.code-block') as HTMLElement | null
  if (!codeBlock) return

  if (button.hasAttribute('data-toggle-code')) {
    const currentMode = codeBlock.dataset.codeMode || 'scroll'
    const nextMode = currentMode === 'scroll' ? 'wrap' : 'scroll'
    codeBlock.dataset.codeMode = nextMode
    if (modeButton) {
      const label = modeButton.querySelector('.mode-label')
      if (label) {
        label.textContent = nextMode === 'scroll' ? 'Wrap' : 'Scroll'
      }
    }
    return
  }

  if (button.hasAttribute('data-toggle-collapse')) {
    const currentCollapsed = codeBlock.dataset.codeCollapsed === 'true'
    const nextCollapsed = !currentCollapsed
    codeBlock.dataset.codeCollapsed = String(nextCollapsed)
    if (collapseButton) {
      const label = collapseButton.querySelector('.collapse-label')
      if (label) {
        label.textContent = nextCollapsed ? 'Expand' : 'Collapse'
      }
    }
    return
  }

  const copyButton = button.hasAttribute('data-copy-code')
    ? button
    : (target?.closest('.copy-btn') as HTMLButtonElement | null)
  if (!copyButton) return

  const code = decodeCopyPayload(copyButton.dataset.copyCode || '')
  if (!code) return

  try {
    await copyText(code)
    indicateCopySuccess(copyButton)
  } catch {
    indicateCopyFailure(copyButton)
  }
}

function decodeCopyPayload(payload: string): string {
  try {
    return decodeURIComponent(payload)
  } catch {
    return payload
  }
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  textarea.style.top = '0'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()

  const successful = document.execCommand('copy')
  document.body.removeChild(textarea)

  if (!successful) {
    throw new Error('Copy failed')
  }
}

function resetCopyButtonState(copyButton: HTMLButtonElement, oldLabelText: string | null, icon: Element | null) {
  const label = copyButton.querySelector('.copy-label')
  if (label) {
    label.textContent = oldLabelText || 'Copy'
  }
  delete copyButton.dataset.copied
  if (icon) {
    icon.innerHTML = `
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
        <rect x="5" y="5" width="7" height="7" rx="1.3"/>
        <path d="M4 11V4.8A1.8 1.8 0 0 1 5.8 3h5.2"/>
      </svg>
    `
  }
}

function indicateCopySuccess(copyButton: HTMLButtonElement) {
  const label = copyButton.querySelector('.copy-label')
  const icon = copyButton.querySelector('.copy-icon')
  if (!label) return

  const oldText = label.textContent
  label.textContent = 'Copied'
  copyButton.dataset.copied = 'true'
  if (icon) {
    icon.innerHTML = `
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
        <path d="M13 4L6.5 10.5 3 7"/>
      </svg>
    `
  }
  window.setTimeout(() => {
    resetCopyButtonState(copyButton, oldText, icon)
  }, 1200)
}

function indicateCopyFailure(copyButton: HTMLButtonElement) {
  const label = copyButton.querySelector('.copy-label')
  if (!label) return

  const oldText = label.textContent
  label.textContent = 'Failed'
  window.setTimeout(() => {
    label.textContent = oldText || 'Copy'
  }, 900)
}
</script>

<style scoped>
.message-row {
  display: flex;
  gap: 12px;
  max-width: 86%;
}

.message-row.user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.message-row.assistant {
  align-self: flex-start;
}

.msg-avatar {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.msg-avatar.assistant {
  background: rgba(32, 58, 122, 0.08);
  color: #203a7a;
  border: 1px solid rgba(32, 58, 122, 0.12);
}

.msg-avatar.user {
  background: rgba(148, 163, 184, 0.10);
  color: #64748b;
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.msg-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.message-row.user .msg-body {
  align-items: flex-end;
}

.msg-role {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.08);
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.msg-bubble {
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.7;
  word-break: break-word;
}

.msg-bubble.user {
  background: linear-gradient(180deg, rgba(226, 232, 240, 0.98), rgba(241, 245, 249, 0.98));
  color: #172033;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-bottom-right-radius: 6px;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.msg-bubble.assistant {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.18);
  color: #172033;
  border-bottom-left-radius: 6px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
}

.msg-content {
  min-width: 0;
}

.markdown-body {
  white-space: normal;
  font-size: 14px;
  line-height: 1.8;
  color: #1e293b;
}

.markdown-body :deep(p) {
  margin: 0 0 0.9em;
}

.markdown-body :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4),
.markdown-body :deep(h5),
.markdown-body :deep(h6) {
  margin: 1em 0 0.55em;
  line-height: 1.22;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #172033;
}

.markdown-body :deep(h1) {
  font-size: 1.45em;
}

.markdown-body :deep(h2) {
  font-size: 1.3em;
}

.markdown-body :deep(h3) {
  font-size: 1.15em;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin: 0.65em 0 0.65em 1.4em;
  padding: 0;
}

.markdown-body :deep(li + li) {
  margin-top: 0.38em;
}

.markdown-body :deep(blockquote) {
  margin: 0.9em 0;
  padding: 0.8em 1em;
  border-left: 3px solid rgba(32, 58, 122, 0.34);
  border-radius: 0 12px 12px 0;
  background: linear-gradient(180deg, rgba(32, 58, 122, 0.04), rgba(32, 58, 122, 0.02));
  color: #475569;
}

.markdown-body :deep(hr) {
  border: 0;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
  margin: 1em 0;
}

.markdown-body :deep(code) {
  padding: 0.12em 0.36em;
  border-radius: 6px;
  background: rgba(148, 163, 184, 0.12);
  font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Monaco, Consolas, monospace;
  font-size: 0.92em;
  color: #0f172a;
}

.markdown-body :deep(pre) {
  margin: 0.9em 0;
  overflow-x: auto;
}

.markdown-body :deep(.code-block .code-pre) {
  margin: 0;
}

.markdown-body :deep(pre code) {
  display: block;
  padding: 1em 1em 0.95em;
  border-radius: 14px;
  background: var(--app-code-bg);
  color: #e5edf8;
  overflow-x: auto;
  white-space: pre;
}

.markdown-body :deep(.code-block) {
  position: relative;
  margin: 0.95em 0;
  border: 1px solid var(--app-code-border);
  border-radius: 16px;
  background: rgba(11, 22, 49, 0.98);
  box-shadow: 0 16px 28px rgba(15, 23, 42, 0.10);
  overflow: hidden;
}

.markdown-body :deep(.code-toolbar) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: rgba(15, 23, 42, 0.36);
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.markdown-body :deep(.code-language) {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.10);
  color: rgba(226, 232, 240, 0.86);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.markdown-body :deep(.code-actions) {
  display: flex;
  align-items: center;
  gap: 8px;
}

.markdown-body :deep(.mode-btn) {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border: 1px solid rgba(226, 232, 240, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(226, 232, 240, 0.82);
  font-weight: 600;
  font-size: 11px;
  cursor: pointer;
}

.markdown-body :deep(.collapse-btn) {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border: 1px solid rgba(226, 232, 240, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(226, 232, 240, 0.82);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.markdown-body :deep(.copy-btn) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid rgba(226, 232, 240, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(226, 232, 240, 0.9);
  font-size: 12px;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
}

.markdown-body :deep(.copy-btn[data-copied="true"]) {
  border-color: rgba(110, 190, 255, 0.5);
  background: rgba(110, 190, 255, 0.12);
  color: #d8f1ff;
}

.markdown-body :deep(.copy-icon) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: currentColor;
}

.markdown-body :deep(.copy-btn:not([data-copied="true"]) .copy-icon svg) {
  opacity: 0.7;
}

.markdown-body :deep(.copy-btn[data-copied="true"] .copy-icon svg) {
  stroke: #d8f1ff;
}

.markdown-body :deep(.copy-btn:hover) {
  transform: translateY(-1px);
  border-color: rgba(226, 232, 240, 0.28);
  background: rgba(255, 255, 255, 0.12);
}

.markdown-body :deep(.copy-btn:active) {
  transform: translateY(0);
}

.markdown-body :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0;
  font-size: 13px;
  color: #1e293b;
}

.markdown-body :deep(.table-wrap) {
  width: 100%;
  overflow-x: auto;
  margin: 0.9em 0;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.04);
}

.markdown-body :deep(.table-wrap table) {
  margin: 0;
  min-width: 100%;
}

.markdown-body :deep(.code-block[data-code-collapsed="true"] .code-pre) {
  display: none;
}

.markdown-body :deep(.code-block[data-code-mode="wrap"] .code-pre code) {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: hidden;
}

.markdown-body :deep(.code-block[data-code-mode="scroll"] .code-pre code) {
  white-space: pre;
  overflow-x: auto;
}

.markdown-body :deep(.code-block .code-pre code) {
  border-radius: 0 0 16px 16px;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  border: 1px solid rgba(148, 163, 184, 0.16);
  padding: 0.48em 0.7em;
  vertical-align: top;
  text-align: left;
}

.markdown-body :deep(th) {
  background: rgba(248, 250, 252, 0.95);
  font-weight: 700;
  color: #334155;
}

.markdown-body :deep(a) {
  color: #203a7a;
  text-decoration: none;
  border-bottom: 1px solid rgba(32, 58, 122, 0.22);
  background: rgba(32, 58, 122, 0.05);
  padding: 0 0.18em;
  border-radius: 4px;
}

.markdown-body :deep(a:hover) {
  border-bottom-color: rgba(32, 58, 122, 0.6);
  background: rgba(32, 58, 122, 0.09);
}

@media (max-width: 640px) {
  .message-row {
    max-width: 96%;
  }

  .msg-bubble {
    padding: 10px 12px;
    font-size: 13px;
  }

  .markdown-body :deep(table) {
    font-size: 12px;
  }

  .markdown-body :deep(th),
  .markdown-body :deep(td) {
    padding: 0.35em 0.45em;
  }

  .markdown-body :deep(.table-wrap) {
    border-radius: 10px;
  }

  .markdown-body :deep(.code-toolbar) {
    gap: 8px;
    padding: 9px 10px;
  }

  .markdown-body :deep(.code-language) {
    font-size: 9px;
    padding: 2px 7px;
  }

  .markdown-body :deep(.collapse-btn),
  .markdown-body :deep(.copy-btn) {
    padding: 4px 8px;
    font-size: 11px;
  }

  .markdown-body :deep(.mode-btn) {
    padding: 3px 8px;
    font-size: 10px;
  }
}

/* Thinking section */
.thinking-section {
  margin-bottom: 6px;
}

.thinking-toggle {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 0;
  background: none;
  border: none;
  color: #9ca3af;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.12s;
}

.thinking-toggle:hover {
  color: #6b7280;
}

.thinking-toggle svg {
  transition: transform 0.15s ease;
}

.thinking-toggle svg.rotated {
  transform: rotate(90deg);
}

.thinking-content {
  margin-top: 6px;
  padding: 10px 14px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-left: 3px solid #d1d5db;
  border-radius: 0 6px 6px 0;
  font-size: 13px;
  line-height: 1.65;
  color: #6b7280;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
