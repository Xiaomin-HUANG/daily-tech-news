/** Parse daily markdown into story cards with source URLs. */

const URL_RE = /https?:\/\/[^\s)\]>]+/g;

function extractMarkdownLink(line) {
  const m = line.match(/\[[^\]]*\]\((https?:\/\/[^)]+)\)/);
  return m ? m[1] : null;
}

function lastUrlInBlock(block) {
  const explicit = block.match(/Source:\s*(https?:\/\/\S+)/i);
  if (explicit) return explicit[1].replace(/[.,;]+$/, "");
  const md = extractMarkdownLink(block);
  if (md) return md;
  const urls = [...block.matchAll(URL_RE)];
  return urls.length ? urls[urls.length - 1][0].replace(/[.,;]+$/, "") : null;
}

function parseGeneral(md, date) {
  const titleMatch = md.match(/^#\s+(.+)/m);
  let headline;
  if (titleMatch) {
    const raw = titleMatch[1].trim();
    headline = raw.includes(date) ? raw : `Tech News · ${date}`;
  } else {
    headline = formatDateTitle(date);
  }

  const windowMatch = md.match(/_Window:[^_]+_/);
  const meta = windowMatch ? windowMatch[0].replace(/^_|_$/g, "") : null;

  const sections = [];
  const sectionRe = /^##\s+(.+)$/gm;
  const headers = [...md.matchAll(sectionRe)];
  for (let i = 0; i < headers.length; i++) {
    const name = headers[i][1].trim();
    const start = headers[i].index + headers[i][0].length;
    const end = i + 1 < headers.length ? headers[i + 1].index : md.length;
    const body = md.slice(start, end).trim();
    sections.push({ name, body, items: parseGeneralSection(name, body) });
  }

  return { headline, meta, sections };
}

function parseGeneralSection(name, body) {
  if (name === "Top stories") {
    return parseGeneralTopStories(body);
  }
  if (name === "Worth a look") {
    return body
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("-"))
      .map((line) => {
        const text = line.replace(/^-\s*/, "");
        const url = lastUrlInBlock(text);
        const title = url ? text.replace(url, "").replace(/:\s*$/, "").trim() : text;
        return { title, summary: null, why: null, source: url, extras: [] };
      });
  }
  if (name === "Trend watch") {
    return body
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("-"))
      .map((line) => {
        const text = line.replace(/^-\s*/, "").replace(/^\*\*|\*\*$/g, "");
        const bold = line.match(/\*\*([^*]+)\*\*/);
        const title = bold ? bold[1] : text.slice(0, 80);
        return { title, summary: text, why: null, source: null, extras: [] };
      });
  }
  return [];
}

function parseGeneralTopStories(body) {
  const chunks = body.split(/\n(?=- \*\*)/).filter((c) => c.trim().startsWith("-"));
  return chunks.map((chunk) => {
    const titleMatch = chunk.match(/- \*\*([^*]+)\*\*/);
    const title = titleMatch ? titleMatch[1].trim() : "Story";
    const whyMatch = chunk.match(/Why it matters:\s*([^\n]+)/i);
    const why = whyMatch ? whyMatch[1].trim() : null;
    const first = chunk.split("\n")[0];
    const afterTitle = first.replace(/- \*\*[^*]+\*\*/, "").trim();
    const summaryMatch = afterTitle.match(/(?:`[^`]+`:\s*)?(.+)/);
    const summary = summaryMatch ? summaryMatch[1].trim() : null;
    return {
      title,
      summary,
      why,
      source: lastUrlInBlock(chunk),
      extras: [],
    };
  });
}

function parseAI(md, date) {
  const tldr = [];
  const tldrBlock = md.match(/## Executive TL;DR\s+([\s\S]*?)(?=\n---|\n## )/);
  if (tldrBlock) {
    tldrBlock[1]
      .split("\n")
      .filter((l) => l.trim().startsWith("-"))
      .forEach((line) => {
        const text = line.replace(/^-\s*/, "").trim();
        const url = lastUrlInBlock(text);
        tldr.push({ text: text.replace(URL_RE, "").replace(/—\s*$/, "").trim(), source: url });
      });
  }

  const sections = [];
  const sectionRe = /^##\s+(\d+\.\s+.+)$/gm;
  const headers = [...md.matchAll(sectionRe)];
  for (let i = 0; i < headers.length; i++) {
    const name = headers[i][1].trim();
    const start = headers[i].index + headers[i][0].length;
    const end = i + 1 < headers.length ? headers[i + 1].index : md.length;
    let body = md.slice(start, end).trim();
    body = body.split(/\n---\s*$/)[0];
    sections.push({ name, items: parseAIItems(body) });
  }

  return { dateTitle: formatDateTitle(date), tldr, sections };
}

function parseAIItems(body) {
  const chunks = body.split(/\n(?=- \*\*`)/).filter((c) => c.trim().startsWith("-"));
  return chunks.map((chunk) => {
    const head = chunk.split("\n")[0];
    const link = extractMarkdownLink(head) || lastUrlInBlock(head);
    const titleMatch = head.match(/\*\*`?\[[^\]]+\]`?\s+(.+?)\*\*/) || head.match(/\*\*(.+?)\*\*/);
    let title = titleMatch ? titleMatch[1].replace(/\s*`?\[(Confirmed|Community-Reported)\]`?\s*$/i, "").trim() : head;
    title = title.replace(/\s*—\s*$/, "").trim();

    const tagMatch = head.match(/`\[(Confirmed|Community-Reported)\]`/i);
    const tag = tagMatch ? tagMatch[1] : null;

    const fields = {};
    for (const line of chunk.split("\n")) {
      const m = line.match(/^\s*-\s*\*\*([^:]+):\*\*\s*(.+)/);
      if (m) fields[m[1].trim()] = m[2].trim();
    }

    return {
      title,
      tag,
      source: link,
      fields,
    };
  });
}

function formatDateTitle(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export { parseGeneral, parseAI, formatDateTitle };