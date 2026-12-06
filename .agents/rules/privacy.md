# Privacy and data-handling rules

`privacy-policy.html` is part of the product surface. Keep it synchronized with the implementation when data practices change.

## Required policy review

Review and update the policy in the same change when code changes any of these areas:

- Requests to Google Gemini or another external endpoint
- API keys, authentication, accounts, or secrets
- Chrome sync storage, local storage, translation history, retention, deletion, export, or backup
- Manifest `permissions` or `host_permissions`
- Analytics, telemetry, advertising, crash reports, logging sent outside the browser, or uninstall surveys
- New information collected or a new purpose for information already collected

For a qualifying change, update the effective date and explain the actual data flow, storage location, retention, deletion path, and external recipient. Check the wording against the source files and `public/manifest.json` before finishing.

## Current data boundaries

- The browser sends selected text, language choices, translation instructions, and the user-provided Gemini API key to Google Gemini for translation requests.
- The extension stores API keys and synchronized preferences in Chrome extension storage.
- The extension stores translation history in Chrome local storage.
- The extension has no developer-operated application server, analytics system, or telemetry pipeline in the current implementation.

Do not copy these statements into new code without checking the implementation. They are a review baseline for future changes.

## Changes that do not require a policy edit

Internal refactors, test-only changes, styling changes, documentation changes unrelated to data practices, and dependency patches do not require an update unless their behavior changes one of the data boundaries above.
