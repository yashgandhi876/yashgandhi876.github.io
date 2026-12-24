---
name: release
description: Publish a new version. Use when I say "release" or "ship it".
---
1. Check that we are on main and nothing is uncommitted. If not, stop and ask.
2. Run all tests. If one fails, stop.
3. Raise the version number and commit it.
4. Add one line per user-facing change to CHANGELOG.md.
5. Create the tag, show me the summary, and wait for my yes before pushing.
