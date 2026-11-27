# Project Chat Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reshape the Chats page to match the supplied project-chat references using real project conversations and existing APIs.

**Architecture:** Replace the project dropdown with a searchable project-conversation sidebar and keep the selected project's thread in a main pane. Reuse the current project/message APIs, add an expanded presentation of the same thread, and use existing file upload/send/download contracts for attachments.

**Tech Stack:** React 18, TypeScript, React Router 6, Tailwind CSS, existing API service, Node `node:test` with Vite SSR helpers.

**Spec:** `docs/superpowers/specs/2026-11-27-project-chat-redesign-design.md`

## Global Constraints

- No backend, database, new endpoints, or API contract changes.
- The current API exposes one project conversation per project; do not invent subchannels or person-to-person Inbox conversations.
- Use only existing project, message, sender, timestamp, and attachment data; do not invent previews, presence, or message history.
- Reuse attachment multipart fields `file` and `project_id`, a 25 MB maximum, and PDF/DOC/DOCX/PNG/JPG/JPEG selection.
- Keep project chat loading, empty, error, retry, and send states explicit.
- Ignore late responses after the selected project changes and preserve drafts changed while a message is sending.
- Do not add voice/video calling or unsupported channel actions.
- Keep responsive behavior and accessible labels for navigation, search, conversation, composer, and expanded view.

## Review Focus

1. **Empty project list or a failed project request:** show a useful empty/error state and do not render a fake conversation. Pin in Task 1 page tests.
2. **Switching projects while messages are loading:** do not flash or append the previous project's messages. Pin in Task 1 page/model tests.
3. **A draft changes during send or the selected project changes:** clear only the submitted draft and append only to the matching conversation. Pin in Task 1 tests.
4. **Attachment upload or message send fails:** retain the selected file and draft, report the error, and keep the attachment scoped to the selected project. Pin in Task 2 tests.
5. **Messages omit optional sender/avatar/time/attachment fields:** render safely without asserting unsupported details. Pin in Task 1 tests.

---

### Task 1: Project chat split-pane layout

**Files:**
- Modify: `src/pages/chat/ProjectChatPage.tsx`
- Modify: `src/pages/chat/projectChatModel.ts`
- Modify: `tests/project-chat-page.test.mjs`
- Modify: `tests/project-chat-model.test.mjs`

**Interfaces:**
- Consume `ProjectChannel`, `toProjectChannels`, `filterProjectChannels`, `unwrapApiList`, `unwrapApiItem`, and `getSentMessageEffects` from `projectChatModel.ts`.
- Add `getProjectMessageAuthor(message: ProjectMessage, currentUser?: User | null): { isMine: boolean; name: string; avatarUrl?: string | null }` to `projectChatModel.ts`.
- Preserve existing model coverage for case-insensitive filtering, project-switch guards, and draft-safe send behavior.
- Keep `api.getProjects`, `api.getProjectMessages`, and `api.sendMessage` as the source of project and conversation data.
- Keep project selection local; each selected project maps to its existing project message thread.

- [ ] **Step 1: Write failing sidebar and search tests**

Add `renders a searchable project sidebar and selected conversation pane` to `tests/project-chat-page.test.mjs`: require a labeled project-chat navigation list and project search input, assert the old project selector is absent, and retain the existing API and stale-response assertions. Keep the existing loading, error, empty, and send-state tests. The existing model test `filters project channels case-insensitively without mutating them` already verifies the search helper's result and source-array preservation.

Add `uses a neutral author label when message sender details are absent` to `tests/project-chat-model.test.mjs`: pass a real-shaped message without optional `user` data and assert `isMine` is false, `name` is `Project member`, and `avatarUrl` is undefined.

- [ ] **Step 2: Run focused tests and verify the missing layout fails**

Run: `node --test tests/project-chat-page.test.mjs tests/project-chat-model.test.mjs`

Expected: FAIL because the page still renders a project dropdown and does not expose the searchable project-chat sidebar.

- [ ] **Step 3: Implement the responsive two-pane project chat**

Replace the dropdown with a labeled project list. Selecting a project loads its thread into the main conversation pane; local search filters only the already-loaded projects. Use `getProjectMessageAuthor` for current-user alignment and safe sender/avatar fallbacks. Preserve current message loading/error/empty states, stale-response protection, attachment downloads, and draft-safe text sending. Do not add unread counts or message previews that the API does not provide.

- [ ] **Step 4: Run focused tests and commit Task 1**

Run: `node --test tests/project-chat-page.test.mjs tests/project-chat-model.test.mjs`

Expected: PASS for project-name filtering, project selection, existing conversation states, and message actions.

```bash
git add src/pages/chat/ProjectChatPage.tsx src/pages/chat/projectChatModel.ts tests/project-chat-page.test.mjs tests/project-chat-model.test.mjs
git commit -m "feat: add project chat split pane" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 2: Attachments and expanded conversation

**Files:**
- Modify: `src/pages/chat/ProjectChatPage.tsx`
- Modify: `tests/project-chat-page.test.mjs`

**Interfaces:**
- Consume the selected project ID and message pane created in Task 1.
- Upload via `api.uploadFile(FormData)` using `file` and `project_id`; send via `api.sendMessage(projectId, { message, file_attachment_id })`.
- Reuse `validateProjectFile` from `src/pages/projects/projectWorkspaceModel.ts` and the existing `downloadFile` helper.

- [ ] **Step 1: Write failing attachment and expanded-view tests**

Add `uploads and sends an attachment for the selected project` and `keeps attachment and draft available after upload or send failure` to `tests/project-chat-page.test.mjs`. Require use of the shared validator, exact multipart fields, the selected project ID, and the returned `file_attachment_id`; verify the retry path reuses an uploaded ID. Add `does not send a pending attachment to a newly selected project` and `expands and closes the selected conversation without losing its draft`, asserting the accessible dialog state and close action.

- [ ] **Step 2: Run focused tests and verify missing behavior fails**

Run: `node --test tests/project-chat-page.test.mjs`

Expected: FAIL because attachment sending and the expanded conversation dialog are not implemented.

- [ ] **Step 3: Implement project-scoped attachment sending**

Add the supported attachment picker and use the shared file validator. Snapshot the project ID for the upload/send sequence; never send an attachment to a different selected project. If upload succeeds but message send fails, retain the returned attachment ID with the selected file so retry does not upload a duplicate. Preserve the typed draft and selected file on request failure; surface request errors.

- [ ] **Step 4: Implement the expanded conversation dialog**

Add an accessible control to expand the selected conversation into the reference-style overlay and a close action that returns to the same project thread. Keep the draft and message state shared with the split-pane view. Do not expose call/video controls.

- [ ] **Step 5: Run focused tests, full verification, and commit Task 2**

Run: `node --test tests/project-chat-page.test.mjs tests/project-chat-model.test.mjs`

Expected: PASS for project-scoped attachments, error retention, dialog accessibility, and preserved conversation/draft state.

Run: `node --test`

Expected: all tests pass.

Run: `npm run build`

Expected: TypeScript and Vite production build succeed.

Review the split-pane and expanded layouts at desktop and narrow viewport widths using the available browser workflow.

```bash
git add src/pages/chat/ProjectChatPage.tsx tests/project-chat-page.test.mjs
git commit -m "feat: add project chat attachments and expanded view" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
