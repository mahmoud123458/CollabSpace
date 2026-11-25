# Remove App Language Switching — Design

## Intent

Remove English/Arabic switching from the entire application and keep the interface consistently English and left-to-right.

## Current State

`LanguageProvider` reads and writes `collabspace_lang`, changes the document language and direction, and supplies translated labels. It is consumed by the login page, sidebar, app layout, and an unused `Navbar` component. `index.html` declares English but does not explicitly declare left-to-right direction; it also loads Cairo, and `index.css` applies Cairo when an element is RTL.

## Approaches

1. Hide the visible switch buttons but retain the language context. This is smaller, but leaves stale Arabic preferences and hidden RTL behavior active.
2. Remove the language context and its references, restore fixed English copy, and explicitly set the document to English/LTR. **Recommended** because the requested scope is the whole app and this prevents an old saved preference from affecting the UI.

## Proposed Design

- Remove `LanguageProvider` from `App.tsx`, remove `useLanguage` dependencies from every component (including the unused `Navbar`), and delete `LanguageContext.tsx`.
- Keep login, sidebar, and navigation labels in English; remove all language-switch controls and RTL-only layout branches.
- Set `lang="en"` and `dir="ltr"` in `index.html`.
- Remove the RTL-only Cairo font rule and Cairo font download.
- Replace the language-specific SSR test with a focused test that confirms the login page renders in English without a language-switch control.
- Preserve authentication, navigation, theme selection, API behavior, and visual design outside the language control.

## Constraints and Non-Goals

- Add no dependencies and make no backend changes.
- Do not translate other pages or redesign the login page.
- Existing `collabspace_lang` storage may remain unused; it must no longer affect rendered language or direction.

## Review Focus

- No language selector remains in routed pages or the unused `Navbar`.
- An existing Arabic local-storage value cannot change the document direction or login copy.
- Login, sidebar navigation, and authentication flows remain functional in English.
