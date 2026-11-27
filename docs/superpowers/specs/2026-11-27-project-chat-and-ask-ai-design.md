# Project Chat and Ask AI Design

## Intent

Make Chats a real conversation between project members and keep AI assistance on its own page, matching the supplied conversation reference.

## Goals

- Use the existing project message endpoints to load and send real messages.
- Show the selected project's conversation with member identities, message bubbles, and a composer.
- Make the project context selectable without adding a fake direct-message feature.
- Move the existing AI conversation to `/ask-ai`; make the Dashboard Ask AI card navigate there.

## Non-goals

- Add private one-to-one messages or change the backend API.
- Invent messages, contacts, reactions, or attachment/link previews unsupported by the API.
- Change unrelated dashboard or navigation behavior.

## Approaches

- Restore the previous project chat page unchanged: lowest risk, but its layout is less like the reference.
- **Selected: reuse its project-message behavior and restyle the conversation.** This preserves real API behavior while better matching the requested screen.

## Decisions

- `/chat` is a project-member conversation, using the existing project list and `/projects/{id}/messages` endpoints.
- Keep the chat view focused on the conversation: select a project from a compact control in the conversation header rather than restoring the old wide sidebar.
- Render real sender names, avatars, timestamps, text, and supported attachments; keep loading, empty, and error states explicit.
- `/ask-ai` renders the current AI chat experience. The Dashboard Ask AI card becomes a clear navigation action and no longer sends prompts inline.
- Preserve the shared top navigation and existing route protections.
