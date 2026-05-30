// === Agent Chat Type Definitions ===

export interface Thread {
  thread_id: string;
  created_at: string;
  updated_at?: string;
  status?: string;
  title?: string;
  values?: {
    title?: string;
    [key: string]: unknown;
  };
  metadata?: Record<string, unknown>;
}

export interface ThreadSearchResult {
  threads: Thread[];
  total: number;
}

export interface ChatMessage {
  role?: "user" | "assistant" | "system";
  type?: "ai" | "human" | "AIMessageChunk" | "tool" | "system";
  content: string;
  thinking?: string;
  tool_calls?: ToolCall[];
  name?: string;
  id?: string;
  chunk_position?: string | null;
  additional_kwargs?: {
    reasoning_content?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** Extract thinking/reasoning content from a message */
export function getThinkingContent(msg: Partial<ChatMessage>): string {
  return (msg.additional_kwargs?.reasoning_content as string) ?? "";
}

/** Normalize API message: map type to role, extract thinking */
export function normalizeMessage(msg: ChatMessage): ChatMessage {
  const thinking = getThinkingContent(msg);
  const base = { ...msg, thinking: thinking || msg.thinking };
  if (base.role) return base;
  if (base.type === "human") return { ...base, role: "user" };
  if (base.type === "ai" || base.type === "AIMessageChunk")
    return { ...base, role: "assistant" };
  if (base.type === "system") return { ...base, role: "system" };
  return { ...base, role: "assistant" };
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface SSEMessageEvent {
  messages: ChatMessage[];
  title?: string;
}

export interface SSETupleEvent {
  content: string;
  type: string;
  langgraph_node?: string;
}

export interface SSECustomEvent {
  type: string;
  task_id?: string;
  [key: string]: unknown;
}

export interface StreamRunRequest {
  assistant_id: string;
  input: {
    messages: { role: string; content: string }[];
  };
  config: {
    recursion_limit: number;
    configurable: {
      thread_id: string;
      thinking_enabled: boolean;
      is_plan_mode: boolean;
    };
  };
  stream_mode: string[];
}

export type SSEEventType =
  | "values"
  | "messages-tuple"
  | "custom"
  | "end"
  | "error";
