# Music Steps — mobile accessibility release checklist

Use this checklist on a real Android phone before describing Music Steps as device-tested. It is intentionally separate from automated tests because React Native type checks and JavaScript tests cannot prove TalkBack behavior, permission timing, file-provider behavior, or share-sheet handoff.

## Device setup

- [ ] Record phone model, Android version, app build identifier and available storage.
- [ ] Test at the default font scale and at 200% display/text size where the device allows it.
- [ ] Enable TalkBack and verify that focus can reach the app title, primary action, exercise controls, file actions and error/status messages.
- [ ] Repeat once with TalkBack turned off to confirm visual focus and touch targets remain usable.

## Core flow

- [ ] First launch works without forced account creation or cloud sync.
- [ ] A user can start a local exercise without granting unrelated permissions.
- [ ] Every icon-only control has an accessible label and a visible text alternative where the action is important.
- [ ] Disabled, loading and completed states are announced or otherwise clear to a screen-reader user.
- [ ] Errors identify what failed and what the user can do next.

## File and privacy flow

- [ ] File selection cancellation returns to the prior state without a crash.
- [ ] Unsupported or very large files are rejected before processing begins.
- [ ] The app does not display tokens, passwords or service URLs in visible error text.
- [ ] Processing a selected file is clearly separated from sharing it with another app or service.
- [ ] The share sheet can be cancelled without losing the current exercise state.
- [ ] Any cached file is removed or retained according to documented behavior.

## Low-resource checks

- [ ] Open and close the app repeatedly while monitoring for crashes or stale state.
- [ ] Background and resume the app during an exercise.
- [ ] Test with low available storage and a longer audio file if the feature supports audio.
- [ ] Confirm the user receives a clear failure message instead of an indefinite spinner.

## Evidence

Record the date, device, OS, build identifier, test result and any issue link. Mark a line **Blocked** rather than **Pass** when a real device or TalkBack run has not yet happened.

Automated tests and CI may support this checklist, but they do not replace it.
