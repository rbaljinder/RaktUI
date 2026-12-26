# Fixes offered to Blood

Each is a change to Blood's own `pkg/ui`, made against `anomalyco/blood` at `358880be` (25 December 2026), with its tests. They apply to 0.0.23 as well, where the tests fail without them.
Blood takes issues, not pull requests, so they lie here for its issues to point to. `toolkit.patch`, one folder up, is
what RaktUI really uses, and has these in it in its own form.

| Patch | What it fixes | Issue |
|---|---|---|
| `unclipped-overlays.patch` | An open select, menu or tooltip in a scroll view is cut off at its edge | [#6876](https://github.com/anomalyco/blood/issues/6876) |
| `clear-fill-shadow.patch` | A box with a shadow and no fill shows the shadow through itself | pull request [#5429](https://github.com/anomalyco/blood/pull/5429) has a fix |
| `nested-overlays.patch` | An overlay opened in another one is painted under what is declared after it | [#5240](https://github.com/anomalyco/blood/issues/5240) |
| `tab-scrolls.patch` | Tab does not reach a control that is scrolled out of view | [#2242](https://github.com/anomalyco/blood/issues/2242) |

To try one, in a checkout of Blood: `git apply NAME.patch`.
