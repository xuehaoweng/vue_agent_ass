<template>
  <div class="chat-input-wrap">
    <textarea
      ref="inputRef"
      v-model="text"
      class="chat-input"
      :disabled="disabled && !isStreaming"
      placeholder="Type a message..."
      rows="1"
      @keydown.enter.exact.prevent="handleSend"
      @keydown.enter.shift.exact="newline"
      @input="autoResize"
    />
    <div class="input-actions">
      <button
        v-if="isStreaming"
        class="btn-cancel"
        @click="$emit('cancel')"
      >
        <svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12">
          <rect x="3" y="3" width="10" height="10" rx="1"/>
        </svg>
        Stop
      </button>
      <button
        v-else
        class="btn-send"
        :disabled="disabled || !text.trim()"
        @click="handleSend"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
          <path d="M2 2l12 6-12 6 4-6-4-6z"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'

const props = defineProps<{
  disabled: boolean
  isStreaming: boolean
}>()

const emit = defineEmits<{
  send: [text: string]
  cancel: []
}>()

const text = ref('')
const inputRef = ref<HTMLTextAreaElement | null>(null)

function autoResize() {
  const el = inputRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 160) + 'px'
}

function handleSend() {
  const trimmed = text.value.trim()
  if (!trimmed || props.disabled) return
  emit('send', trimmed)
  text.value = ''
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.style.height = 'auto'
    }
  })
}

function newline() {
  text.value += '\n'
}
</script>

<style scoped>
.chat-input-wrap {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 18px;
  padding: 12px 12px 12px 16px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.05);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.chat-input-wrap:focus-within {
  border-color: rgba(32, 58, 122, 0.28);
  box-shadow: 0 0 0 4px rgba(32, 58, 122, 0.08), 0 16px 34px rgba(15, 23, 42, 0.07);
  transform: translateY(-1px);
}

.chat-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: #172033;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.7;
  resize: none;
  min-height: 24px;
  max-height: 160px;
}

.chat-input::placeholder {
  color: #94a3b8;
}

.chat-input:disabled {
  opacity: 0.5;
}

.input-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-send {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: linear-gradient(180deg, #203a7a, #1a3168);
  border: 1px solid rgba(32, 58, 122, 0.18);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, box-shadow 0.12s ease, transform 0.12s ease;
}

.btn-send:hover:not(:disabled) {
  background: linear-gradient(180deg, #284688, #203a7a);
  box-shadow: 0 8px 16px rgba(32, 58, 122, 0.18);
  transform: translateY(-1px);
}

.btn-send:disabled {
  background: #cbd5e1;
  cursor: not-allowed;
}

.btn-cancel {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(239, 68, 68, 0.06);
  border: 1px solid rgba(239, 68, 68, 0.18);
  color: #b91c1c;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.12s ease;
}

.btn-cancel:hover {
  background: rgba(239, 68, 68, 0.09);
}
</style>
