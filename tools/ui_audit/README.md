# UI audit: no text over a button, another text or the edge

Headless checks of the real game (owner's rule, 24.12.2026). Needs the dev server on port 5199 (`npx vite --port 5199`) and Playwright
(`PLAYWRIGHT=/path/to/playwright` if it is not found). Restart the dev server after editing code, or the scripts see two copies of the save.

- `node run.mjs [out] [names]`: every menu screen and tab, EN and ES: overlaps, labels too big for their button, buttons that touch, contrast below 3:1.
- `node match.mjs [out] [seconds] [seeds] [en780]`: plays by itself and checks four times a second. `PRACTICE=1|runout|return`, `CITY=Paris`,
  `HEIGHTS=640,700,800`, `SHOTS=8` (a picture every 8 checks).
- `node extra.mjs [out]`: questions, every tutorial slide, cutscenes and the camp games over a tall match.
