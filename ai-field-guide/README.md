# AI Field Guide

How to get faster with Claude Code, Codex and other AI tools, in plain words.

**Use it here: https://yashgandhi.app/ai-field-guide/**

## Change it

The page is built from `content/`. Edit a file there, then run `node build.mjs`. There is nothing to install. If you change `style.css`, `demos.js` or a video, raise `V` in `build.mjs` so browsers fetch the new copy.

- `content/guide.md`: the chapters. `content/qa.md`: the questions. `content/commands.md`: the command table.
- `content/files/`: the example files. `content/figs/`: the diagrams. `content/videos.json`: the words in the videos.
- Tool names, commands, models and prices were checked on 24 December 2026. They change often. The date also stands in the page.

## Videos

`video/scenes.js` draws them, `node video/render.mjs` makes the files in `media/`. It needs `playwright` and `ffmpeg`.

## Tests

`node test/run.mjs` builds the page, checks it, and plays every demo in a browser. It needs `playwright`.
