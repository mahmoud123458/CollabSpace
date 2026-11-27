# Project Chat and Ask AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Make `/chat` a real project-member conversation and move the existing AI conversation to `/ask-ai`, reachable from the Dashboard Ask AI card.

**Architecture:** Reuse the existing project message endpoints and the earlier project-chat model safeguards. Put a compact project selector in the conversation header, keep message history and composer in the main view, and leave AI messages on a separate route.

**Tech Stack:** React, TypeScript, React Router, existing API service, Node.js test runner, Vite.

**Spec:** `docs/superpowers/specs/2026-11-27-project-chat-and-ask-ai-design.md`

## Global Constraints

- `/chat` is a project-member conversation, using the existing project list and `/projects/{id}/messages` endpoints.
- Do not add private one-to-one messages or change the backend API.
- Render real sender names, avatars, timestamps, text, and supported attachments; keep loading, empty, and error states explicit.
- `/ask-ai` renders the current AI chat experience. The Dashboard Ask AI card becomes a clear navigation action and no longer sends prompts inline.
- Preserve the shared top navigation and existing route protections.

## Review Focus

- Empty project list or a project with no messages should show a clear empty state, not a blank panel; cover with the page/model tests in Task 1.
- Direct and nested API envelopes should produce the same project/message lists; cover both in Task 1.
- Messages authored by the signed-in user should appear on the outgoing side, and other project members on the incoming side; cover with a focused chat presentation test in Task 1.
- Switching projects while a message request is pending must not display the old project's messages in the new conversation; cover in Task 1.
- Failed message loads or sends must remain visible as errors and must not discard the user's draft; cover in Task 1.

---

### Task 1: Restore project-member chat

**Files:**
- Create: `src/pages/chat/ProjectChatPage.tsx`
- Create: `src/pages/chat/projectChatModel.ts`
- Create: `tests/project-chat-model.test.mjs`
- Create: `tests/project-chat-page.test.mjs`

**Interfaces:**
- Consumes: `api.getProjects`, `api.getProjectMessages`, `api.sendMessage`, `Project`, `ProjectMessage`, and `useAuth`.
- Produces: `ProjectChannel { id: number; projectId: number; name: string; type: 'channel'; avatarText: string }`; `toProjectChannels(projects: Project[]): ProjectChannel[]`; `filterProjectChannels(channels: ProjectChannel[], query: string): ProjectChannel[]`; `unwrapApiList<T>(response: unknown): T[]`; `unwrapApiItem<T>(response: unknown): T | null`; and `getSentMessageEffects(currentProjectId: number | null, targetProjectId: number, currentDraft: string, submittedText: string): { appendToCurrentProject: boolean; clearDraft: boolean }`.

- [ ] **Step 1: Write failing model and page tests**

Test direct and nested API envelopes, project filtering, empty projects/messages, sent-message response unwrapping, draft preservation when a different draft is typed during send, and ignoring a late message response after switching projects. Add focused page assertions for sender-side alignment, sender identity/avatar, supported attachment links, message loading/error/empty states, and use of the existing project message endpoints.

- [ ] **Step 2: Run the focused tests and confirm they fail**

Run: `node --test tests/project-chat-model.test.mjs tests/project-chat-page.test.mjs`
Expected: FAIL because the project chat files do not exist in the working tree yet.

- [ ] **Step 3: Implement the project conversation**

Implement the model contracts above. Build a protected Chats view that loads project channels and the selected channel's messages, selects a project from a compact header control, aligns own messages right and other members' messages left, and sends messages through the existing API. Keep async responses scoped to the currently selected project. Render only returned sender, avatar, timestamp, message, and supported attachment data; show explicit loading, empty, and error states.

- [ ] **Step 4: Run project chat tests**

Run: `node --test tests/project-chat-model.test.mjs tests/project-chat-page.test.mjs`
Expected: PASS for API envelope handling, conversation presentation, project switching, and message sending/error behavior.

### Task 2: Separate Ask AI from Chats

**Files:**
- Modify: `src/appRouteModel.ts`
- Modify: `src/App.tsx`
- Modify: `src/pages/dashboard/DashboardPage.tsx`
- Modify: `tests/app-route-inventory.test.mjs`
- Modify: `tests/project-list-model.test.mjs`

**Interfaces:**
- Consumes: `ProjectChatPage` from Task 1 and the existing `AIChatPage`.
- Produces: `APP_ROUTES.askAI === '/ask-ai'`; `/chat` renders `ProjectChatPage`; `/ask-ai` renders `AIChatPage`.

- [ ] **Step 1: Add failing route and Dashboard navigation tests**

Assert that `/chat` remains the Chats navigation destination, `/ask-ai` is a protected route, Dashboard Ask AI links to `/ask-ai`, and the Dashboard no longer submits AI prompts inline.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/app-route-inventory.test.mjs tests/project-list-model.test.mjs`
Expected: FAIL because the Ask AI route and Dashboard navigation action are not yet present.

- [ ] **Step 3: Wire the separate routes and Dashboard action**

Add the `/ask-ai` route constant and protected route. Point `/chat` to `ProjectChatPage`, keep `AIChatPage` on `/ask-ai`, and replace the Dashboard's inline Ask AI form with a link/button to that route.

- [ ] **Step 4: Run route and Dashboard tests**

Run: `node --test tests/app-route-inventory.test.mjs tests/project-list-model.test.mjs tests/ai-chat.test.mjs`
Expected: PASS; the project-chat route, separate Ask AI route, and existing AI response parsing remain intact.

### Task 3: Verify the integrated change

**Files:** No additional files.

- [ ] **Step 1: Run the complete test suite**

Run: `node --test`
Expected: all tests pass.

- [ ] **Step 2: Run the production build**

Run: `npm run build`
Expected: TypeScript checks and Vite production build succeed.
