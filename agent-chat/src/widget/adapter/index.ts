import type { ChatMessage, StreamRunRequest, Thread } from '../../types/agent'
import {
  createThread as defaultCreateThread,
  getThreadState as defaultGetThreadState,
  searchThreads as defaultSearchThreads,
  streamRun as defaultStreamRun,
} from '../../api/agent'

export interface AgentChatAdapter {
  createThread(title?: string): Promise<Thread>
  searchThreads(limit?: number, offset?: number): Promise<Thread[]>
  getThreadState(threadId: string): Promise<{ messages: ChatMessage[]; title?: string }>
  streamRun(
    threadId: string,
    content: string,
    callbacks: Parameters<typeof defaultStreamRun>[2],
  ): AbortController
}

const defaultAdapter: AgentChatAdapter = {
  createThread: defaultCreateThread,
  searchThreads: defaultSearchThreads,
  getThreadState: defaultGetThreadState,
  streamRun: defaultStreamRun,
}

let activeAdapter: AgentChatAdapter = defaultAdapter

export function configureAgentChatAdapter(adapter: Partial<AgentChatAdapter>) {
  activeAdapter = {
    ...defaultAdapter,
    ...adapter,
  }
}

export function resetAgentChatAdapter() {
  activeAdapter = defaultAdapter
}

export function getAgentChatAdapter() {
  return activeAdapter
}

export { defaultAdapter }
export type { ChatMessage, StreamRunRequest, Thread }
