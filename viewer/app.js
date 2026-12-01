import { parseGeneral, parseAI, formatDateTitle } from "./parse.js";

const $ = (sel, root = document) => root.querySelector(sel);

function sourceLink(url) {
  if (!url) return "";
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    /* keep full url */
  }
  return `<div class="source-row"><a class="source-link" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">Source · ${escapeHtml(host)}</a></div>`;
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

function renderGeneralCard(item) {
  return `
    <article class="card">
      <h3>${escapeHtml(item.title)}</h3>
      ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ""}
      ${item.why ? `<p class="why"><strong>Why it matters:</strong> ${escapeHtml(item.why)}</p>` : ""}
      ${sourceLink(item.source)}
    </article>`;
}

function renderAIItem(item) {
  const tag =
    item.tag === "Confirmed"
      ? `<span class="tag tag-confirmed">Confirmed</span>`
      : item.tag === "Community-Reported"
        ? `<span class="tag tag-community">Community</span>`
        : "";
  const fields = Object.entries(item.fields)
    .map(
      ([k, v]) =>
        `<p><span class="field-label">${escapeHtml(k)}:</span> ${escapeHtml(v)}</p>`,
    )
    .join("");
  return `
    <article class="card">
      <h3>${escapeHtml(item.title)}${tag}</h3>
      ${fields}
      ${sourceLink(item.source)}
    </article>`;
}

function renderGeneral(data) {
  const parts = [];
  if (data.meta) {
    parts.push(`<p class="hero-sub">${escapeHtml(data.meta)}</p>`);
  }
  for (const sec of data.sections) {
    if (!sec.items.length) continue;
    parts.push(`<h3 class="subsection-title">${escapeHtml(sec.name)}</h3>`);
    parts.push(sec.items.map(renderGeneralCard).join(""));
  }
  return parts.join("") || `<p class="empty">No general tech stories for this date.</p>`;
}

function renderAI(data) {
  const parts = [];
  if (data.tldr.length) {
    parts.push(`<h3 class="subsection-title">Executive TL;DR</h3>`);
    parts.push(
      `<ul class="tldr-list">${data.tldr
        .map(
          (t) =>
            `<li>${escapeHtml(t.text)}${t.source ? ` — <a class="source-link" href="${escapeAttr(t.source)}" target="_blank" rel="noopener">source</a>` : ""}</li>`,
        )
        .join("")}</ul>`,
    );
  }
  for (const sec of data.sections) {
    parts.push(`<h3 class="subsection-title">${escapeHtml(sec.name)}</h3>`);
    parts.push(
      sec.items.length
        ? sec.items.map(renderAIItem).join("")
        : `<p class="empty">No items in this section.</p>`,
    );
  }
  return parts.join("") || `<p class="empty">No AI technical brief for this date.</p>`;
}

async function loadDay(date, paths) {
  const errors = [];
  let generalMd = "";
  let aiMd = "";

  const [gRes, aRes] = await Promise.all([
    fetch(`../${paths.general}/${date}.md`),
    fetch(`../${paths.ai}/${date}.md`),
  ]);

  if (gRes.ok) generalMd = await gRes.text();
  else errors.push(`General news file missing for ${date}.`);

  if (aRes.ok) aiMd = await aRes.text();
  else errors.push(`AI technical file missing for ${date}.`);

  return { generalMd, aiMd, errors };
}

async function main() {
  const heroDate = $("#hero-date");
  const heroSub = $("#hero-sub");
  const generalEl = $("#general-content");
  const aiEl = $("#ai-content");
  const errorEl = $("#errors");
  const dateSelect = $("#date-select");

  let manifest;
  try {
    const res = await fetch("./manifest.json");
    manifest = await res.json();
  } catch {
    errorEl.hidden = false;
    errorEl.textContent =
      "Could not load manifest.json — run: python3 viewer/generate_manifest.py";
    return;
  }

  const { dates, paths } = manifest;
  if (!dates.length) {
    heroDate.textContent = formatDateTitle(new Date().toISOString().slice(0, 10));
    generalEl.innerHTML = `<p class="empty">Add dated .md files under general_news_in_tech/ and technical_news_in_AI/, then regenerate the manifest.</p>`;
    return;
  }

  dates.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    dateSelect.appendChild(opt);
  });

  const params = new URLSearchParams(location.search);
  const initial = params.get("date") && dates.includes(params.get("date")) ? params.get("date") : dates[0];
  dateSelect.value = initial;

  async function show(date) {
    errorEl.hidden = true;
    errorEl.textContent = "";
    heroDate.textContent = formatDateTitle(date);
    heroSub.textContent = `Daily brief · ${date}`;
    history.replaceState(null, "", `?date=${date}`);

    const { generalMd, aiMd, errors } = await loadDay(date, paths);
    if (errors.length) {
      errorEl.hidden = false;
      errorEl.textContent = errors.join(" ");
    }

    generalEl.innerHTML = generalMd
      ? renderGeneral(parseGeneral(generalMd, date))
      : `<p class="empty">No general tech file for ${date}.</p>`;
    aiEl.innerHTML = aiMd
      ? renderAI(parseAI(aiMd, date))
      : `<p class="empty">No AI technical file for ${date}.</p>`;
  }

  dateSelect.addEventListener("change", () => show(dateSelect.value));
  await show(initial);
}

main();