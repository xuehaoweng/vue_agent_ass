<template>
  <div class="agent-chat-workspace">
    <SessionList />
    <main class="main-panel">
      <ChatPanel />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import SessionList from '../components/SessionList.vue'
import ChatPanel from '../components/ChatPanel.vue'
import { useThreadStore } from '../stores/threads'
import {
  configureAgentChatAdapter,
  resetAgentChatAdapter,
  type AgentChatAdapter,
} from './adapter'

defineOptions({
  name: 'AgentChatWorkspace',
})

const props = withDefaults(
  defineProps<{
    autoLoadThreads?: boolean
    adapter?: Partial<AgentChatAdapter>
  }>(),
  {
    autoLoadThreads: true,
  },
)

const threadStore = useThreadStore()

if (props.adapter) {
  configureAgentChatAdapter(props.adapter)
} else {
  resetAgentChatAdapter()
}

onMounted(() => {
  if (props.autoLoadThreads) {
    threadStore.loadThreads()
  }
})
</script>

<style scoped>
.agent-chat-workspace {
  display: flex;
  height: 100vh;
  gap: 14px;
  padding: 14px;
  background: transparent;
  color: #172033;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  overflow: hidden;
}

.agent-chat-workspace > * {
  min-height: 0;
}

.main-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.06);
  overflow: hidden;
}

@media (max-width: 640px) {
  .agent-chat-workspace {
    gap: 10px;
    padding: 10px;
  }

  .main-panel {
    border-radius: 16px;
  }
}
</style>
