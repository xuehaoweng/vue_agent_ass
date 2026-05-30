# Agent Chat

Agent Chat 是一个基于 Vue 3、TypeScript、Vite、Pinia 和 Element Plus 的 Agent 聊天前端。它对接 LangGraph 后端，支持多轮会话、历史记录恢复和 SSE 流式输出。

## 功能

- 会话列表：加载、排序和切换历史 thread。
- 新建会话：通过 LangGraph thread API 创建新对话。
- 聊天面板：发送用户消息并展示 Agent 回复。
- 流式输出：解析 `text/event-stream`，实时展示回复内容。
- 思考内容：支持展示后端返回的 thinking 内容。
- 工具状态：支持展示自定义流事件中的任务执行状态。
- 可复用组件：通过 `AgentChatWorkspace` 作为聊天工作区入口。

## 技术栈

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router
- Element Plus

## 环境要求

- Node.js 18 或更高版本
- npm
- 可访问的 LangGraph/Agent 后端服务

## 安装

```bash
npm install
```

## 本地开发

```bash
npm run dev
```

Vite 默认监听：

```text
http://localhost:5173
```

当前配置中，开发服务会监听 `0.0.0.0`，便于从其他机器访问。

## 构建

```bash
npm run build
```

该命令会先运行 TypeScript 类型检查，然后通过 Vite 生成生产产物。

## 预览构建产物

```bash
npm run preview
```

## 后端接口配置

前端代码使用相对路径 `/api/langgraph` 访问后端。开发环境下，Vite 会把 `/api` 代理到：

```text
http://10.254.0.231:2026
```

配置文件：

```text
vite.config.ts
```

相关配置：

```ts
server: {
  host: "0.0.0.0",
  port: 5173,
  proxy: {
    "/api": {
      target: "http://10.254.0.231:2026",
      changeOrigin: true,
    },
  },
}
```

如果后端地址变化，修改 `target` 即可。

## 主要接口

前端当前使用的 LangGraph 接口包括：

- `POST /api/langgraph/threads`：创建 thread。
- `POST /api/langgraph/threads/search`：查询 thread 列表。
- `GET /api/langgraph/threads/{thread_id}/state`：获取 thread 状态和历史消息。
- `POST /api/langgraph/threads/{thread_id}/runs/stream`：发起流式对话。

流式对话默认使用：

```json
{
  "assistant_id": "lead_agent",
  "config": {
    "recursion_limit": 100,
    "configurable": {
      "thinking_enabled": true,
      "is_plan_mode": false
    }
  },
  "stream_mode": ["values", "messages-tuple", "custom"]
}
```

更完整的后端接入说明见仓库根目录的 `WEB_FRONTEND_INTEGRATION.md`。

## 源码结构

```text
src/
├── api/
│   └── agent.ts                 # Agent API 客户端和 SSE 解析
├── components/
│   ├── ChatInput.vue            # 消息输入区
│   ├── ChatPanel.vue            # 主聊天面板
│   ├── MessageItem.vue          # 单条消息展示
│   └── SessionList.vue          # 会话列表
├── stores/
│   ├── chat.ts                  # 聊天消息、流式状态和错误状态
│   └── threads.ts               # thread 列表、当前会话和历史加载
├── types/
│   └── agent.ts                 # Agent 类型定义和消息归一化
├── utils/
│   └── markdown.ts              # Markdown 渲染工具
├── views/
│   └── ChatView.vue             # 页面级聊天视图
├── widget/
│   ├── adapter/                 # 可替换的 Agent API 适配器
│   ├── AgentChatWorkspace.vue   # 聊天工作区组件
│   └── index.ts                 # widget 导出入口
├── App.vue
├── main.ts
└── style.css
```

## 状态管理

`stores/chat.ts` 管理当前聊天窗口的状态：

- 当前消息列表
- 是否正在流式生成
- 流式内容和 thinking 内容
- 工具执行状态
- 错误信息

`stores/threads.ts` 管理会话状态：

- thread 列表
- 当前选中的 thread
- 新建 thread
- 加载历史消息
- 更新会话标题

## 嵌入方式

主入口组件是 `AgentChatWorkspace`：

```vue
<template>
  <AgentChatWorkspace />
</template>

<script setup lang="ts">
import { AgentChatWorkspace } from './widget'
</script>
```

组件支持传入自定义 adapter，用于替换默认 API 实现，便于嵌入其他前端系统。

## 注意事项

- 当前 README 描述的是前端项目，不包含后端 Agent 服务部署。
- 浏览器无法直接访问后端时，需要保持 `/api` 代理可用。
- SSE 空闲超时时间在 `src/api/agent.ts` 中设置为 5 分钟。
- 当前仓库未初始化为正常 Git 仓库，推送前需要先创建 Git 仓库并配置远程地址。
