# General tech daily brief — file format

Output path: `general_news_in_tech/YYYY-MM-DD.md`

The viewer parser (`viewer/parse.js`) expects this structure. Deviations may cause missing or misformatted cards.

## Template

```markdown
# Tech News: <Weekday> YYYY-MM-DD

_Window: optional note about the reporting window._

## Top stories

- **Headline** `[optional timestamp]`: Summary paragraph.
  Why it matters: One sentence.
  Source: https://example.com/article

(repeat 3–8 items)

## Worth a look

- Short one-liner with link inline or at end: https://...

## Trend watch

- **Theme name:** One or two sentences tying stories together.
```

## Rules of thumb

- **Filename:** `YYYY-MM-DD.md` only (ISO date).
- **Top stories:** Each story is one `-` block; title in `**bold**`; include `Source: https://...` or a markdown link the parser can detect.
- **Worth a look:** Single-line bullets starting with `-`.
- **Trend watch:** Bullets; optional `**bold**` label at the start of the line.

This file documents format only. Editorial sourcing and filtering for general tech may be defined by your team’s research process or a Cursor `tech-news-tracker` agent.