# AI Field Guide

How AI works and how to work with it, in plain words: 23 chapters, visual demos, three short videos with a voice, a small language model inside the page, and interview questions.

**Use it here: https://yashgandhi.app/ai-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. It runs every example and every solution, and stops if a solution is wrong. If you change a `.js` or `.css` file or a video, raise `v` in `guide.mjs`. The writing format is explained in `guide-kit/README.md`.

This guide adds these kinds of block:

- `lab label`: runs in the page, one command per line.
- `show label`: only shown. `prompt label`: a prompt to copy. `recipe label`: a prompt that opens on click.
- `claude label` and `codex label`: commands for one tool. If they follow each other, they stand side by side. `bash label`, `text label`: for both.
- `file name | language | label | tool`: an example file from `content/files/`.
- `video id`: from `content/videos.json` and `media/`. `commands label`: the table in `content/commands.md` with a search box.
- `task id | question`: `given:`, `then:`, `state: both` (what the model knows and the last answer) or `state: then` (only what `then:` says), `hint:`, `sol:`.

Tool names, commands, models and prices were checked on 24 December 2026. They change often. The date also stands in the text (`content/effort.md`, `content/figs/prices.html`, `content/about-questions.html`).

## How the practice works

- `lab.js` is the small AI: it counts which word followed the last two, cuts text into tokens, and searches notes with a map of about 100 words that was made by hand. Nothing leaves the browser.
- `pieces.js` holds the 1,500 token pieces. `train.mjs` learned them from the text of the other guides. If you run it again, the examples about tokens may change.

## Videos

The words are in `content/videos.json`. `video/voice.py` speaks them into `video/voice/` (its first lines say what it needs), always with the same voice: `af_heart` from the free Kokoro model. `video/scenes.js` draws the pictures, and `node video/render.mjs` puts both together in `media/`. It needs `playwright` and `ffmpeg`. After changing words, run `voice.py`, then `render.mjs`, then the build.

## Tests

- `node test/run.mjs`: tokens put together again are the text, the chances are compared with a second way of counting, every example and solution runs, and the links are checked.
- From the main folder, with `playwright` installed: `node guide-kit/test/browser.cjs ai-field-guide` opens all pages at phone and desktop widths, and `node ai-field-guide/test/play.cjs` plays every demo to its goals.
