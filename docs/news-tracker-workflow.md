# Daily Tech News Tracker — How it works

## Flow (what actually runs)

```text
“Track today’s news” in chat
  ├─ tech-news-tracker → general tech rules + recent general briefs ──┐
  └─ tech-info-tracker → AI technical rules + recent AI briefs ────────┤
                                                                     ▼
             Each agent, for its own feed:
             WebSearch → candidate links and snippets
                 ↓
             WebFetch → readable page text → verify source, date, and claims
                 ↓
             Filter by scope and 24-hour window → deduplicate → rank
                 ↓
             Save dated Markdown in general_news_in_tech/ or technical_news_in_AI/
                 ↓
             generate_manifest.py → manifest.json
                 ↓
             app.js loads the manifest and both briefs for the selected date
                 ↓
             parse.js reads Markdown → app.js renders cards
```

**There is no news scraper in the repo.** The top half is agent-led web research using tools provided by the runtime. The bottom half indexes and displays finished files. There is no checked-in RSS collector, website crawler, or scheduled news job.

## What happened when you said “track today’s news”

1. On December 3, 2026, the chat launched `tech-news-tracker` and `tech-info-tracker` in parallel. The earlier December 2 run initially launched only the general tracker; the AI column stayed empty until the AI tracker ran separately.
2. The general tracker was directed to read `.cursor/agents/tech-news-tracker.md`, `GENERAL_brief_format.md`, and recent general briefs. Its rules call for checking Hacker News, The Verge, Ars Technica, TechCrunch, and at least one developer-focused source such as GitHub Trending or Lobsters. It prefers primary sources and targets 8–12 top stories.
3. The AI tracker was directed to read `AI_info_tracker.md` and the previous AI brief. It prioritizes original releases, papers, model cards, and changelogs from sources such as arXiv, Hugging Face, GitHub, and official engineering blogs. It ranks up to five items per section across models and APIs, methods and tooling, and risks. Risk items distinguish confirmed findings from community reports.
4. Both agents were asked to check original publication or release times against the preceding 24 hours, drop repeats unless there was a material update, and write source-linked briefs. They reported saving both `2026-12-03.md` files and regenerating the manifest. The exact queries, URLs fetched, and rejected candidates are not recorded in the repo; the run summaries are not a complete tool-call audit.
5. When that date is opened, the viewer reads `viewer/manifest.json` and requests both dated files. The date index is a **union**, so seeing a date in the dropdown does not mean both briefs exist.

## 1. Big picture: two different “parses”

- **Research side:** `WebFetch` turns a source URL into readable Markdown. The LLM then interprets that text: it identifies the claim, publisher, original date, and relevant evidence, and writes a new brief. This extraction is a judgment call, not a checked-in parser that guarantees the same result every run.
- **Viewer side:** `viewer/parse.js` takes the already-written brief as a string and recognizes headings, bullets, field labels, and source URLs. `viewer/app.js` renders those fields as HTML cards. This side never reads an external news article and never calls an LLM. A malformed brief can produce missing or incomplete cards even when the file loads.

## 2. How the LLM agent searches the web

The agent chooses each query and URL. The examples below show the actual tool input shapes, not a shell script and not a replay of the December 3 queries.

### Step 1 — Discovery: `WebSearch`

1. Take the feed scope and reporting window from the task. Use the recent briefs to identify topics already covered.
2. Form a targeted query by combining the topic, source domain, release name or version, and date as useful. Search both broad discovery sources and likely primary publishers.
3. Call `WebSearch`. `search_term` is required; `explanation` is optional:

   ```json
   {
     "search_term": "site:arxiv.org/abs agent evaluation benchmark December 2026",
     "explanation": "Find candidate primary papers for the AI technical brief."
   }
   ```

4. Use returned URLs and snippets to shortlist candidates. A search result is a lead: its snippet may omit a caveat, its displayed date may be an update date, and its ranking does not establish importance or coverage. If a news article points to a release note, model card, or original paper, follow that link.

### Step 2 — Verification: `WebFetch`

1. Pass a fully formed source URL to `WebFetch`:

   ```json
   {
     "url": "https://arxiv.org/abs/2612.01575"
   }
   ```

   This is an example of a primary-source URL, not a claim that the paper or any associated weights qualify for a specific brief.

2. Read the returned text and check what was actually published: a release, a paper, a changelog entry, a revised article, or a claim reported by someone else. Verify the headline facts in the source; qualify vendor benchmarks as vendor-reported and community issues as community-reported.
3. Find the **original** publication or release time, not the time the result was indexed or the article was last edited. For example, a run at 17:35 CET on December 3 starts its 24-hour window at 16:35 UTC on December 2. A source dated only “December 2” might be on either side of that cutoff. A date-only source is sufficient only when the possible publication times are all within the window; otherwise look for a more precise timestamp rather than inventing one.
4. Compare the candidate with recent briefs and other reports. Keep a material new development, not another write-up of yesterday’s release. Use the original source link in the AI brief; prefer it in the general brief.

**Tool boundaries:** `WebSearch` returns discovery results, not verified evidence. `WebFetch` is read-only and returns a readable Markdown representation, which may be cached or incomplete. It does not authenticate, access localhost or private IPs, return bodies for unsuccessful HTTP responses, or fetch binaries such as PDFs. For a paper, try the public abstract or HTML page before relying on a PDF link.

## 3. What “parse the website” actually means

The repo has no third-party HTML selectors, DOM crawler, headless browser, or per-site extraction code. The web tool handles fetching and conversion outside the repo; the reader sees the returned text, not the original page’s live DOM. The converter’s internal implementation and JavaScript-rendering behavior are not established by this workflow. If a timestamp or a dynamically loaded section is absent from the returned text, the agent has not verified it.

The viewer does use the DOM **of its own page** in `app.js`. That is separate from extracting news: its `fetch()` calls load only the local manifest and the two same-site Markdown files. Source links are displayed for readers, not fetched again by the viewer.

The scripts beside the research workflow are:

- `python3 viewer/generate_manifest.py` — scans the two folders for filenames shaped like `YYYY-MM-DD.md` and writes the combined, newest-first date list. No network calls.
- `./viewer/serve.sh` — switches to the repo root, regenerates the manifest, and serves the files on port `8765`.
- `viewer/parse.js` and `viewer/app.js` — parse the brief format and render the static viewer.
- `.github/workflows/pages.yml` — on a push to `main` or a manual dispatch, regenerates the manifest and publishes the static site to GitHub Pages. It does not run either tracker.

## 4. Failure and limits: decision tree

```text
Candidate discovered
├─ No readable source or fetch failed?
│  ├─ Try the correct URL or a public publisher copy, release note, or abstract.
│  └─ Still no source that supports the claim? Omit it; a snippet is not enough.
├─ Original publication time uncertain?
│  ├─ Look for an authoritative timestamp (release record, changelog, or paper history).
│  └─ Older than 24h or still overlaps the cutoff? Omit from the verified brief.
├─ Conflicting claims or partial evidence?
│  ├─ Check the original source and retain only supported facts.
│  └─ For AI risks, label a credible unresolved report “Community-Reported.”
├─ Same event already covered?
│  ├─ No material change → omit.
│  └─ Material update → cite and summarize the update, not the initial launch.
└─ Relevant, in-window, and supported → rank, cite, and write.
```

If a feed is missing in the viewer, first check whether its dated Markdown file exists. Run the missing tracker if it does not. If both files exist, regenerate the manifest, check that the server root is the repo root, and check the failing brief against its format rules.

This tree describes how the tracker **should** handle failures. It does not certify earlier editions: the December 3 general tracker, for example, reported carrying a December 2 CISA statement with no precise publication time, so that item’s fit within the 24-hour window was not established. Search coverage is not exhaustive, and the repo stores final briefs and citations, not raw pages, a search history, or a reproducible verification log.


