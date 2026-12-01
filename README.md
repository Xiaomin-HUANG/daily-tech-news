# Daily Tech News Tracker

Static web app that displays two daily markdown briefings:

| Feed | Folder | Topic |
|------|--------|--------|
| General tech | `general_news_in_tech/` | Companies, policy, products, outages, funding, etc. |
| AI technical | `technical_news_in_AI/` | Models, APIs, methods, tooling, risks for app engineers |

The viewer reads dated `YYYY-MM-DD.md` files, parses them in the browser, and lets users pick an edition from a dropdown.

**Git repository:** https://github.com/Xiaomin-HUANG/daily-tech-news

---

## What you need to run it

| Requirement | Notes |
|-------------|--------|
| **Python 3** | Standard library only (no `pip install`). Used to regenerate `viewer/manifest.json`. |
| **HTTP server** | Any static file server whose **document root is the repo root** (not only `viewer/`). |
| **Optional** | Nginx, Caddy, Apache, or GitHub Pages (workflow included). |

There is no database, no Node.js build step, and no runtime backend. Google Fonts are loaded from the CDN in `viewer/index.html` (needs outbound HTTPS for typography; the app still works if fonts are blocked).

---

## Repository layout

```
tech_news_tracker/
├── index.html                 # Redirects to viewer/
├── general_news_in_tech/      # One .md per calendar day (general brief)
├── technical_news_in_AI/      # One .md per calendar day (AI technical brief)
├── AI_info_tracker.md         # Editorial rules for AI technical briefs (read by tech-info-tracker)
├── GENERAL_brief_format.md    # Markdown shape for general briefs (read by tech-news-tracker)
├── viewer/
│   ├── index.html             # Main UI
│   ├── app.js                 # Loads manifest + markdown, renders cards
│   ├── parse.js               # Markdown parsers (must match file format)
│   ├── styles.css
│   ├── manifest.json          # Generated list of available dates
│   ├── generate_manifest.py   # Scans folders → manifest.json
│   └── serve.sh               # Local dev: manifest + python http.server
├── .cursor/agents/
│   └── tech-news-tracker.md   # Versioned copy; install to ~/.cursor/agents/
└── .github/workflows/pages.yml # GitHub Pages deploy on push to main
```

After adding or removing any `*.md` under the two news folders, run:

```bash
python3 viewer/generate_manifest.py
```

---

## Run locally (quickest)

From the repo root:

```bash
./viewer/serve.sh
```

Then open: **http://127.0.0.1:8765/viewer/**  
(Root URL http://127.0.0.1:8765/ redirects via `index.html`.)

Equivalent manual steps:

```bash
cd /path/to/tech_news_tracker
python3 viewer/generate_manifest.py
python3 -m http.server 8765
```

Use another port if 8765 is taken: `python3 -m http.server 8080` and open `http://127.0.0.1:8080/viewer/`.

**Important:** Serve from the **repository root**. The viewer fetches markdown at `../general_news_in_tech/DATE.md` and `../technical_news_in_AI/DATE.md` relative to `viewer/`.

---

## Deploy on a server

### Option A — GitHub Pages (already configured)

1. Push this repo to GitHub (or fork `daily-tech-news`).
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. On each push to `main`, workflow `.github/workflows/pages.yml`:
   - runs `python3 viewer/generate_manifest.py`
   - publishes the **entire repo** as the site artifact
4. Site entry point: `https://<user>.github.io/<repo>/viewer/`

You can also trigger a deploy manually: **Actions → Publish read-only site → Run workflow**.

### Option B — Nginx (example)

Install files under e.g. `/var/www/daily-tech-news`. After each content update:

```bash
cd /var/www/daily-tech-news
python3 viewer/generate_manifest.py
```

Minimal server block (adjust `server_name` and paths):

```nginx
server {
    listen 80;
    server_name news.example.com;
    root /var/www/daily-tech-news;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Users should open `https://news.example.com/viewer/`.

### Option C — Caddy

```text
news.example.com {
    root * /var/www/daily-tech-news
    file_server
}
```

Regenerate the manifest after content changes (same as above).

### Option D — systemd + Python (internal LAN)

For a simple always-on internal host, a oneshot or cron job can refresh the manifest before or after new `.md` files land; serve with `python3 -m http.server` behind a reverse proxy only if acceptable for your security policy (Python’s built-in server is not hardened for public internet exposure—prefer Nginx/Caddy in production).

---

## Updating daily content

1. Add or update files named **`YYYY-MM-DD.md`** in:
   - `general_news_in_tech/`
   - `technical_news_in_AI/` (can omit one side for a day; the UI shows a friendly message)
2. Regenerate the manifest:
   ```bash
   python3 viewer/generate_manifest.py
   ```
3. Redeploy or refresh static files on the server (or push to `main` for GitHub Pages).

### Markdown format (must match parsers)

The viewer expects a stable structure. **Changing formats requires editing `viewer/parse.js`.**

**General tech** (`general_news_in_tech/YYYY-MM-DD.md`):

- Title: `# Tech News: <weekday> YYYY-MM-DD`
- Optional: `_Window: ..._`
- Sections: `## Top stories`, `## Worth a look`, `## Trend watch`
- Top stories: bullets with `**Title**`, optional `Why it matters:`, and `Source: https://...`

**AI technical** (`technical_news_in_AI/YYYY-MM-DD.md`):

- Follow the template and rules in **`AI_info_tracker.md`**
- Sections include `## Executive TL;DR` and numbered `## 1. ...` / `## 2. ...` / `## 3. ...` blocks
- Items use nested bullets with `**Field name:**` lines and primary source links

See existing files under both folders for working examples.

### Automated briefings (Cursor IDE)

On the author’s machine, daily briefs are normally produced by **Cursor subagents**. Install agent definitions from this repo into `~/.cursor/agents/` (e.g. copy `.cursor/agents/tech-news-tracker.md`). The repo also holds **spec/format** files; both sides are part of the editorial workflow.

| Feed | Cursor agent definition (author machine) | In-repo companion doc | Output |
|------|------------------------------------------|-------------------------|--------|
| General tech | `.cursor/agents/tech-news-tracker.md` in repo → `~/.cursor/agents/` (`tech-news-tracker`) | `GENERAL_brief_format.md` (parser contract; keep agent output aligned) | `general_news_in_tech/YYYY-MM-DD.md` |
| AI technical | `~/.cursor/agents/tech-info-tracker.md` (`tech-info-tracker`) | `AI_info_tracker.md` (agent reads this as source of truth) | `technical_news_in_AI/YYYY-MM-DD.md` |

Invoke the agents by name in Cursor (e.g. “run today’s tech-news-tracker” / `tech-info-tracker`). They are not shell scripts, but they are **core tooling** for whoever maintains the daily markdown—not optional if you rely on automated research instead of hand-written briefs.

That automation is **optional for hosting**. The server only needs the markdown files plus a regenerated `manifest.json`.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| “Could not load manifest.json” | Run `python3 viewer/generate_manifest.py` from repo root. |
| Empty date dropdown | No `YYYY-MM-DD.md` files in the news folders, or manifest not regenerated. |
| Stories missing for a date | Filename must be exactly `YYYY-MM-DD.md`; one file per feed per day. |
| Blank page / 404 for markdown | HTTP server document root must be **repo root**, not `viewer/` only. |
| Stale dates after git pull | Run `generate_manifest.py` again on the server. |

---

## Security notes

- Read-only static site; no authentication or write API.
- External links open in a new tab (`rel="noopener noreferrer"`).
- Briefings may contain third-party URLs; review content before publishing internally if required by policy.

---

## License / ownership

Internal project; adjust license and hosting policy as your organization requires.