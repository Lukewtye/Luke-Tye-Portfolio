# luketye.dev, multi-file version

## What's here
| path | what it is |
|---|---|
| `index.html`, `site.css` | the page; no inline script or style, so the CSP can be `'self'` only |
| `src/land.js`, `src/pi-board.js` | source for the page script: model, scroll zones, Pi status |
| `land.js` | built bundle (three.js 0.188 tree-shaken in); this is what gets served |
| `case.json` | case mesh, from the OpenSCAD parts |
| `board-top.png`, `src/board-top.svg` | the Pi 5 board artwork from the old site, as a texture |
| `fonts/` | JetBrains Mono 400/500/600/700, latin subset, OFL licence |
| `copy/copy-deck.md`, `tools/copy-deck.py` | rewrite the site's text without touching HTML |
| `deploy/portfolio.conf` | new nginx config: CSP, caching, gzip, allowlisted paths only |
| `deploy/deploy.list`, `deploy/update-portfolio.sh` | multi-file deploy, per-file atomic copy, keeps `status.json` |
| `deploy/pi-status.sh` | adds `ssd_gb_day` (no root); everything else unchanged |

## Rewriting the copy (on your Mac, in this folder)
    python3 tools/copy-deck.py todo      # which blocks still have placeholders
    open copy/copy-deck.md               # rewrite the text under each ## [id]
    python3 tools/copy-deck.py apply     # writes it into index.html
Edit straight in the HTML too if you like; apply refuses to overwrite a block that changed
underneath it and tells you which, then `extract` refreshes the deck.

## Rebuilding the script (only after editing src/)
    npm install && npm run build

## Going live (when the repo is restructured)
1. Repo: put these files under `site/` (with `site/deploy.list`), keep `deploy/` beside it.
2. Pi: copy `deploy/portfolio.conf` over `~/sites/portfolio.conf` (keep a dated .bak), then
   `~/sites/run-portfolio.sh` to recreate the container with it.
3. Pi: replace `~/sites/update-portfolio.sh` with the new one and run it.
4. Pi: replace `~/sites/pi-status.sh` with the new one; the timer picks it up next minute.
5. Check: every listed path 200, `/notes.txt` style strays 404, header line goes "live".
Rollback: `git checkout v1-single-file`, old `portfolio.conf.bak`, old deploy script.

## Held on purpose
- Repo commits and the GitHub restructure.
- `ssd_life_pct` (needs a root job to read SMART). The page shows the dated Dec 22
  measurement until the Pi publishes it, and never shows it on the model's screen without it.
