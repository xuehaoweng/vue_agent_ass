# Agent Chat Frontend

这是一个基于 Vue 3、TypeScript 和 Vite 的 Agent 聊天前端项目。当前仓库的主要代码位于 `agent-chat/`，用于对接 LangGraph/Agent 后端，提供会话列表、历史消息恢复和 SSE 流式聊天能力。

## 项目用途

该前端把后端 Agent 封装成一个可在浏览器中使用的聊天工作区：

- 创建和加载 LangGraph thread 会话。
- 发送用户消息并接收流式回复。
- 显示 Agent 思考内容和工具执行状态。
- 在会话列表中切换历史对话。
- 通过 Vite dev proxy 将浏览器请求转发到后端服务。

## 目录结构

```text
.
├── agent-chat/                  # Vue 前端项目
│   ├── src/
│   │   ├── api/agent.ts         # LangGraph API 和 SSE 流式响应处理
│   │   ├── components/          # 聊天面板、输入框、消息、会话列表
│   │   ├── stores/              # Pinia 状态管理
│   │   ├── types/               # Agent/消息类型定义
│   │   ├── widget/              # 可复用聊天工作区组件与适配器
│   │   ├── App.vue              # 应用入口组件
│   │   └── main.ts              # Vue 应用启动入口
│   ├── vite.config.ts           # Vite 配置和 /api 代理
│   ├── package.json             # npm 脚本和依赖
│   └── README.md                # 前端项目详细说明
├── WEB_FRONTEND_INTEGRATION.md  # 后端接口接入说明
├── PROGRESS.md                  # 当前交付记录
└── agent-chat.zip               # 已打包的前端交付压缩包
```

## 快速开始

进入前端项目目录：

```bash
cd agent-chat
```

安装依赖：

```bash
npm install
```

启动开发服务：

```bash
npm run dev
```

默认开发地址通常是：

```text
http://localhost:5173
```

## 后端代理

开发环境中，前端请求 `/api` 会由 Vite 代理到：

```text
http://10.254.0.231:2026
```

配置位置：

```text
agent-chat/vite.config.ts
```

如果后端地址变化，需要修改 `server.proxy["/api"].target`。

## 常用命令

```bash
npm run dev      # 启动本地开发服务
npm run build    # 类型检查并构建生产产物
npm run preview  # 本地预览生产构建
```

## 相关文档

- `agent-chat/README.md`：前端项目运行、配置和模块说明。
- `WEB_FRONTEND_INTEGRATION.md`：LangGraph/Agent 后端接口接入说明。
- `PROGRESS.md`：当前打包交付记录。

## Git 状态

当前目录未初始化为正常 Git 仓库，也没有配置远程仓库。需要推送代码时，请先初始化仓库并添加远程地址。
