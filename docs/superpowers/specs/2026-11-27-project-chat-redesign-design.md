# Project Chat Redesign

## Intent

Reshape the existing Chats page to match the supplied project-chat wireframes while keeping project conversations usable with the APIs already available.

## Current state

`ProjectChatPage` currently selects a project from a dropdown and displays one project message thread. The API supports listing projects, loading and sending project messages, project file uploads, and downloading message attachments. This frontend repository has no direct-message or call APIs.

## Approaches

1. **Project chats only, selected by the user.** Replace the project dropdown with a searchable project-conversation sidebar and show the selected thread in a message pane. Keep all data backed by the existing project and message APIs. Do not fabricate an Inbox, private conversations, project subchannels, members, previews, or presence.
2. **Add real Inbox and private conversations.** This matches the person-to-person screens but requires direct-message APIs or a backend repository, neither of which is available here.

Approach 1 was selected because it can deliver a real working chat without inventing conversations or changing the backend contract.

## Design

- Preserve the shared application header and its navigation.
- Use a two-pane Chats page: a left sidebar with a Chats heading, project-chat list, local project search, and selected-project styling; a right pane with the selected project conversation.
- Treat each project as one conversation because that is the only channel identity exposed by the current API. Label it generically as a project conversation; do not synthesize team or public channels.
- Match the reference conversation header, message bubbles, sender avatars/names/times, attachment presentation, and bottom composer. Use only message and project values returned by the API.
- Match the supplied large conversation-window state as an optional expanded view of the currently selected project conversation. Closing it returns to the same selection and draft.
- Keep message loading, empty, request-error, retry, and send states explicit. Ignore late responses after the selected project changes.
- Keep sending text and downloading existing attachments. Add attachment sending only through the existing file upload contract (`file` and `project_id` multipart fields, 25 MB maximum, PDF/DOC/DOCX/PNG/JPG/JPEG) and `file_attachment_id` message field; surface upload/send errors without discarding the draft or selected file.
- Do not add Inbox, direct messages, call/video controls, fake previews, or unsupported channel actions. Do not add endpoints or backend changes.
- On narrow screens, keep the conversation usable without horizontal overflow and make navigation between the project list and selected thread clear.

## Non-goals

- Private person-to-person Inbox and its data model.
- Voice/video calling, presence, unread state not supplied by the existing API, and new server-side channel entities.
- Static or screenshot-derived sample data.

## Builder decisions

- The normal view is the split pane shown in the selected-channel reference; the large window reference is an expanded presentation of the same selected thread.
- Project search filters the projects already loaded for the sidebar; it does not invent a server search API.
- If an API response lacks a sender avatar, sender name, timestamp, or attachment metadata, omit that value or use a neutral visual fallback without asserting unsupported facts.
