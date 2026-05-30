# Business Chat UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Retheme the chat app into a more commercial, enterprise-grade AI workspace with denser sidebar metadata, calmer message surfaces, and editor-like code blocks.

**Architecture:** Keep the current Vue component structure and re-skin existing surfaces instead of introducing new UI primitives. Centralize palette and depth in global CSS variables, then refine the sidebar, chat panel, message renderer, and input area so they share one restrained visual language.

**Tech Stack:** Vue 3, TypeScript, scoped CSS, global CSS variables

---

### Task 1: Global Theme Tokens

**Files:**
- Modify: `src/style.css`

- [ ] **Step 1: Define enterprise-oriented color, radius, shadow, and surface variables**
- [ ] **Step 2: Update the page background, scrollbar, and selection styling**
- [ ] **Step 3: Run the app and verify the theme reads as light commercial UI**

### Task 2: Sidebar Density and Hierarchy

**Files:**
- Modify: `src/components/SessionList.vue`

- [ ] **Step 1: Tighten list spacing and strengthen current-session highlight**
- [ ] **Step 2: Rework title/date hierarchy for denser, clearer scanning**
- [ ] **Step 3: Verify active session state remains obvious at desktop and mobile widths**

### Task 3: Chat Surface and Status Treatments

**Files:**
- Modify: `src/components/ChatPanel.vue`
- Modify: `src/components/MessageItem.vue`
- Modify: `src/components/ChatInput.vue`

- [ ] **Step 1: Convert message bubbles into more document-like content blocks**
- [ ] **Step 2: Consolidate Thinking / Executing / Completed into understated status chips**
- [ ] **Step 3: Restyle the composer so it feels like part of the same workbench**

### Task 4: Code Blocks and Tables

**Files:**
- Modify: `src/utils/markdown.ts`
- Modify: `src/components/MessageItem.vue`

- [ ] **Step 1: Make code blocks look like compact editor cards with language, copy, and collapse controls**
- [ ] **Step 2: Keep long tables readable with softer borders and restrained scrolling**
- [ ] **Step 3: Verify code copy, wrap/scroll, and collapse interactions still work**

### Task 5: Responsive Polish

**Files:**
- Modify: `src/components/SessionList.vue`
- Modify: `src/components/ChatPanel.vue`
- Modify: `src/components/MessageItem.vue`
- Modify: `src/components/ChatInput.vue`

- [ ] **Step 1: Reduce padding and font sizes on narrow screens**
- [ ] **Step 2: Make the right panel breathe on mobile without losing density**
- [ ] **Step 3: Run a production build and inspect for regressions**
