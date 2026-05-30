# Web 前端接入指南

本文档面向准备新起一个前端项目、对接 DeerFlow Agent 的同学。

## 1. 接入结论

- 前端可以直接把 Agent 当成一个“可流式对话的在线能力”来用。
- 推荐使用 `thread_id + SSE` 的方式做多轮对话。
- 这套后端**不是 WebSocket**，流式返回是 **HTTP SSE**，响应头是 `Content-Type: text/event-stream`。
- 如果只是快速联调，也可以先走无状态接口，不强制先建线程。

## 1.1 当前服务地址

如果你们是给浏览器前端接入，优先使用统一入口：

- `http://10.254.0.231:2026`

这台机器上的端口含义一般是：

- `2026`：Nginx 统一入口，前端应该优先连这个
- `8001`：Gateway 服务内部端口，通常不直接给浏览器访问
- `2024`：LangGraph 服务内部端口，通常也不直接给浏览器访问

也就是说，**前端同学一般写 2026，不写 2024**。

如果用路径来区分：

- `http://10.254.0.231:2026/api/langgraph`：LangGraph 线程、run、state、流式对话
- `http://10.254.0.231:2026/api`：Gateway 业务接口，比如模型、MCP、技能、线程列表

## 2. 推荐的调用方式

### 方式 A: 标准聊天模式

适合正式前端产品。

流程：

1. 前端加载会话列表，拿到已有 `thread_id`
2. 用户点击历史会话时，直接复用这个 `thread_id`
3. 新建会话时，先创建一个新的 `thread_id`
4. 每次发送消息时，用同一个 `thread_id` 调用流式接口

推荐接口：

- `POST /api/langgraph/threads`
- `POST /api/langgraph/threads/{thread_id}/runs/stream`
- `GET /api/langgraph/threads/{thread_id}/state`
- `POST /api/threads/search`（如果你是直接接本仓库 gateway）

如果你用的是本仓库前端同款 LangGraph SDK，线程列表通常直接通过 SDK 的 `threads.list()` / `threads.search()` 获取，不必自己手写底层 HTTP 路由。

### 方式 B: 快速联调模式

适合先验证“能不能跑通”。

直接调用：

- `POST /api/runs/stream`

如果请求体里带了 `config.configurable.thread_id`，会复用这个线程；
如果没带，后端会自动生成一个临时线程。

## 3. 基础概念

### thread_id

- `thread_id` 是会话 ID。
- 它代表“一段连续对话”，不是某一次提问。
- 页面刷新后，只要还保留这个 `thread_id`，就可以继续聊。

### run

- `run` 是一次具体的消息请求。
- 每次用户发送一条新消息，都会产生一个新的 run。

### stream

- `runs/stream` 是这次 run 的返回方式。
- 它只是“这次请求如何返回结果”，不是会话本体。

## 4. 接口说明

### 4.1 创建线程

如果你走 LangGraph SDK / `/api/langgraph` 这条面，线程创建用：

```http
POST /api/langgraph/threads
Content-Type: application/json
```

请求体：

```json
{
  "metadata": {
    "source": "web"
  }
}
```

如果你想自己指定线程 ID，也可以传：

```json
{
  "thread_id": "your-thread-id",
  "metadata": {
    "source": "web"
  }
}
```

返回示例：

```json
{
  "thread_id": "abc123",
  "created_at": "2026-05-08T10:00:00Z",
  "metadata": {
    "source": "web"
  }
}
```

如果你走 Gateway 业务接口，也可以创建线程：

```http
POST /api/threads
Content-Type: application/json
```

这两个接口的目标都是拿到一个 `thread_id`，但它们属于不同的 API 面。

### 4.2 查询会话列表

推荐优先使用 LangGraph SDK：

- `client.threads.list()`
- `client.threads.search()`

如果你是直接接本仓库的 gateway 业务接口，也可以用：

```http
POST /api/threads/search
Content-Type: application/json
```

请求体示例：

```json
{
  "limit": 50,
  "offset": 0
}
```

列表中的 `thread_id` 就是后续继续对话要用的 ID。

常用查询接口还包括：

- `GET /api/langgraph/threads/{thread_id}/state`
- `GET /api/langgraph/threads/{thread_id}/runs`

### 4.3 获取线程状态

```http
GET /api/langgraph/threads/{thread_id}/state
```

用途：

- 恢复当前会话内容
- 读取标题 `title`
- 页面刷新后恢复聊天记录

### 4.4 发起流式对话

```http
POST /api/langgraph/threads/{thread_id}/runs/stream
Content-Type: application/json
```

请求体示例：

```json
{
  "assistant_id": "lead_agent",
  "input": {
    "messages": [
      {
        "role": "user",
        "content": "帮我分析这个告警"
      }
    ]
  },
  "config": {
    "recursion_limit": 100,
    "configurable": {
      "thread_id": "6acdd3fa-94e0-48b6-88f7-75825aba2cf4",
      "thinking_enabled": true,
      "is_plan_mode": false
    }
  },
  "stream_mode": ["values", "messages-tuple", "custom"]
}
```

说明：

- `assistant_id` 默认用 `lead_agent`
- `config.configurable.thread_id` 用来保持上下文
- `recursion_limit` 建议显式传 `100`
- `stream_mode` 推荐至少带 `values` 和 `messages-tuple`

### 4.5 无状态流式对话

```http
POST /api/runs/stream
Content-Type: application/json
```

示例：

```json
{
  "assistant_id": "lead_agent",
  "input": {
    "messages": [
      {
        "role": "user",
        "content": "先帮我试跑一下"
      }
    ]
  },
  "config": {
    "configurable": {
      "thinking_enabled": true
    }
  },
  "stream_mode": ["values", "messages-tuple", "custom"]
}
```

如果未传 `thread_id`，后端会自动创建临时线程。

## 5. SSE 返回格式

流式接口返回的是 SSE，不是 WebSocket。

浏览器收到的响应类似：

```text
event: values
data: {"messages":[...],"title":"..."}

event: messages-tuple
data: [{"content":"正在分析...","type":"ai"}, {"langgraph_node":"lead_agent"}]

event: custom
data: {"type":"task_running","task_id":"..."}

event: end
data: {}
```

前端需要做的事情：

1. 打开 HTTP 流
2. 解析 `event` / `data`
3. 把 `messages-tuple` 里的增量追加到 UI
4. 把 `values` 用于同步完整状态
5. 收到 `end` 后结束本次请求

## 6. 最小前端实现建议

### 6.1 页面状态

建议至少保存这几个状态：

- `threadId`
- `messages`
- `isStreaming`
- `threads` 列表

### 6.2 推荐流程

1. 页面加载时，先请求会话列表
2. 用户点击某个会话，保存对应 `thread_id`
3. 用户发送消息时，用当前 `thread_id` 调用流式接口
4. 如果是新会话，先创建线程，再开始第一轮对话
5. 页面刷新后，依旧从会话列表恢复 `thread_id`

### 6.3 选型建议

- 如果你们想最快复用当前项目的前端写法：优先走 LangGraph SDK
- 如果你们只想做一个很薄的外部前端：也可以直接调 Gateway 的 `/api/threads/search` 和 `/api/runs/stream`
- 不建议把两套接口混着写，最好一个项目里先定一条主线

### 6.3 最小请求示例

```ts
async function sendMessage(threadId: string, text: string) {
  const res = await fetch(`/api/langgraph/threads/${threadId}/runs/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      assistant_id: "lead_agent",
      input: {
        messages: [{ role: "user", content: text }],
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
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Request failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // 这里按 SSE 协议切分和解析即可
    console.log(buffer);
  }
}
```

## 7. 新项目接入建议

如果前端准备新起一个项目，建议按下面的边界拆：

- 页面层：聊天页、会话列表页、详情页
- 数据层：线程列表、线程状态、流式消息
- 协议层：SSE 解析、断线重连、错误提示
- 能力层：工单助手、巡检助手、信息查询助手

这样后面即使 Agent 编排变复杂，前端也不用大改。

### 7.1 环境变量建议

如果你要自己起一个独立前端项目，建议至少准备两个后端地址：

```bash
NEXT_PUBLIC_BACKEND_BASE_URL=http://localhost:2026
NEXT_PUBLIC_LANGGRAPH_BASE_URL=http://localhost:2026/api/langgraph
```

- `BACKEND_BASE_URL` 用于模型、技能、上传、会话列表等业务接口
- `LANGGRAPH_BASE_URL` 用于线程、状态、run、SSE 流式对话

如果前端和后端不是同源部署，需要额外处理：

- Nginx 反向代理
- 或浏览器跨域 CORS 配置

当前仓库默认是通过 Nginx 统一入口来规避这部分复杂度。

## 8. 常见问题

### Q1. 每次提问都要新建线程吗？

不需要。通常一个会话对应一个 `thread_id`，后续多轮对话复用同一个线程。

### Q2. `runs/stream` 是 WebSocket 吗？

不是，是 HTTP SSE。

### Q3. 后端重启后还能继续聊吗？

可以，但前提是：

- 前端还保存着同一个 `thread_id`
- 后端 checkpointer 使用的是持久化存储，不是纯内存

### Q4. 能不能先不管会话列表，只验证一下能不能跑？

可以，直接调用 `/api/runs/stream`。

## 9. 推荐优先级

如果你们前端准备先验证项目是否可接，建议按这个顺序做：

1. 先跑通 `POST /api/runs/stream`
2. 再接 `POST /api/langgraph/threads`
3. 然后接 `POST /api/langgraph/threads/{thread_id}/runs/stream`
4. 最后补 `GET /api/threads` 和 `GET /api/langgraph/threads/{thread_id}/state`
