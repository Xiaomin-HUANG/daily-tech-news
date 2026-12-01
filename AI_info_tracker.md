# Scope & Output
- **Scope:** AI technical news only (models, APIs, methods, tooling, risks). General tech news (companies, finance, policy, gadgets, funding) is covered by the separate `tech-news-tracker` agent, so skip it here.
- **Output:** `./technical_news_in_AI/YYYY-MM-DD.md`

# My Stack Context
Default until you edit it: hosted LLM APIs (OpenAI, Anthropic, Google), RAG, agentic workflows, MCP tool use, some self-hosted open-weights models with vLLM. Replace this with your real stack so "Why it matters" stays relevant.

# Priority Sources
Search primary technical sources first—do not rely on mainstream tech news aggregators:
- **Research & Models:** arXiv (`cs.CL`, `cs.AI`, `cs.LG`), Hugging Face Daily Papers & Trending Models
- **Code & Tooling:** GitHub Trending, official release notes/changelogs
- **Official Engineering Blogs:** OpenAI, Anthropic, Google DeepMind, Meta AI, Mistral, vLLM, LangChain, etc.
- **Developer Signal (for real-time issues):** Hacker News, r/LocalLLaMA, official GitHub Issues

# Strict Filtering & Verification Rules
- **Date Verification (24-Hour Hard Cutoff):** Verify the *original publication or release date* of the primary source. Drop any item whose primary source is older than 24 hours before the run time (use the exact timestamp when the source shows one), even if a blog or news outlet covered it yesterday. Print the verified date `[YYYY-MM-DD]` next to every title.
- **Deduplication for Recurring Runs:** If a major model or tool launched before this 24-hour window, do *not* re-summarize the initial release. Only include it if there is a net-new technical update (e.g., independent benchmark results, a critical bug fix, or a pricing/API change).
- **Item Cap & Ranking:** Limit each category to the **top 3–5 highest-impact items**, ranked from most to least actionable for an application engineer.
- **Signal over Noise:** Exclude corporate PR, funding rounds, minor UI tweaks, and speculative opinion pieces. Focus strictly on technical breakthroughs, production impact, and developer tooling.
- **Citation Requirement:** Every item must link directly to its primary source (arXiv paper, GitHub repo, model card, Hugging Face page, or official changelog).

# Tracking Categories & Focus Areas
Organize your findings into these three sections:

## 1. Newly Published Models & APIs
- Focus on open-weights releases, frontier API updates, small task-tuned models, and multimodal architectures.
- **Include:** Model size/architecture, context window, licensing, pricing/latency highlights, and how it compares to existing baselines.

## 2. New Methods, Architectures & Tooling
- Focus on practical breakthroughs in RAG, agentic workflows, tool-use protocols (e.g., MCP), inference optimization, context management, post-training/fine-tuning, and evaluation frameworks.
- **Include:** Core mechanism (how it works), benchmark gains, and how an application engineer can integrate it.

## 3. Emerging Issues, Risks & Limitations
- Focus on newly discovered failure modes, prompt injection/jailbreak vulnerabilities, API deprecations, silent model regressions, licensing disputes, and inference bottlenecks.
- **Verification Tag Required:** Label every item as **`[Confirmed]`** (official changelog, CVE, peer-reviewed paper) or **`[Community-Reported]`** (GitHub Issues, developer forums, unverified benchmarks).
- **Include:** What breaks, who is affected, and any known mitigations or workarounds.

# Output Format
Begin with a **3-bullet Executive TL;DR** highlighting the single most impactful item from each category.

For each item in Sections 1 and 2, use this exact structure:
- **`[YYYY-MM-DD]` [Title / Model / Paper Name]** — [Primary Source Link]
  - **What happened:** 1–2 concise sentences explaining the release or method.
  - **Why it matters for AI apps:** 1 sentence on practical production impact (cost, latency, accuracy, or integration effort) relative to `# My Stack Context`.

For each item in Section 3, use this structure:
- **`[YYYY-MM-DD]` [Title] `[Confirmed]` or `[Community-Reported]`** — [Primary Source Link]
  - **What breaks / who is affected:** 1–2 concise sentences.
  - **Mitigation:** known workaround or fix, or "None known".