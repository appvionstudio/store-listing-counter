"use strict";

// Character limits as published in the Google Play Console and App Store Connect help pages.
const STORES = {
  play: [
    { id: "play_name", label: "App name", max: 30, checks: ["playTitle"] },
    { id: "play_short", label: "Short description", max: 80 },
    { id: "play_full", label: "Full description", max: 4000, tall: true },
    { id: "play_notes", label: "Release notes", max: 500, tall: true }
  ],
  apple: [
    { id: "ios_name", label: "App name", max: 30 },
    { id: "ios_subtitle", label: "Subtitle", max: 30 },
    { id: "ios_promo", label: "Promotional text", max: 170 },
    { id: "ios_keywords", label: "Keywords", max: 100, checks: ["keywords"],
      hint: "Comma-separated. Not shown to users." },
    { id: "ios_desc", label: "Description", max: 4000, tall: true },
    { id: "ios_whatsnew", label: "What's New", max: 4000, tall: true }
  ]
};

const KEY_DRAFTS = "slc.drafts.v1";
const KEY_STORE = "slc.store.v1";
const NEAR = 0.9;

const fieldsEl = document.getElementById("fields");
const savedEl = document.getElementById("saved");
const clearBtn = document.getElementById("clear");
const tabs = Array.from(document.querySelectorAll(".tabs button"));

let drafts = readJSON(KEY_DRAFTS, {});
let store = localStorage.getItem(KEY_STORE) === "apple" ? "apple" : "play";
let saveTimer = null;
let clearTimer = null;

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" ? value : fallback;
  } catch (e) {
    return fallback;
  }
}

// Count user-perceived characters where the browser supports it, code points otherwise.
const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

function countChars(text) {
  if (!text) return 0;
  if (segmenter) {
    let n = 0;
    for (const _ of segmenter.segment(text)) n++;
    return n;
  }
  return Array.from(text).length;
}

function words(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
}

const PLAY_TITLE_TERMS = [
  ["best"], ["top"], ["#1"], ["no. 1", "no.1", "number one", "number 1"],
  ["free"], ["sale"], ["discount"], ["cashback"], ["app of the year"], ["editors' choice", "editor's choice", "editors choice"]
];

function playTitleNotes(text) {
  const notes = [];
  const lower = text.toLowerCase();
  const found = [];
  for (const group of PLAY_TITLE_TERMS) {
    for (const term of group) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = /^[\p{L}\p{N}]/u.test(term) && /[\p{L}\p{N}]$/u.test(term)
        ? new RegExp("(^|[^\\p{L}\\p{N}])" + escaped + "($|[^\\p{L}\\p{N}])", "u")
        : new RegExp(escaped, "u");
      if (pattern.test(lower)) { found.push(term); break; }
    }
  }
  if (found.length) {
    notes.push({ warn: true, text: "Google Play's metadata policy does not allow ranking or promotional words in the app name. Found: " + found.map(t => "“" + t + "”").join(", ") + "." });
  }
  if (/\p{Extended_Pictographic}/u.test(text)) {
    notes.push({ warn: true, text: "Emoji are not allowed in a Google Play app name." });
  }
  if (/([!?*~$.,:;|_+=-])\1/.test(text)) {
    notes.push({ warn: true, text: "Repeated special characters are not allowed in a Google Play app name." });
  }
  const letters = text.replace(/[^\p{L}]/gu, "");
  if (letters.length >= 4 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) {
    notes.push({ warn: true, text: "All capitals are only allowed when that is how your brand is written." });
  }
  return notes;
}

function keywordNotes(text) {
  const notes = [];
  if (/,\s/.test(text)) {
    notes.push({ tip: true, text: "Spaces after commas count toward the 100 characters. Use “a,b,c”." });
  }
  const list = text.split(",").map(k => k.trim().toLowerCase()).filter(Boolean);
  const seen = new Set();
  const dupes = new Set();
  for (const k of list) { if (seen.has(k)) dupes.add(k); seen.add(k); }
  if (dupes.size) {
    notes.push({ warn: true, text: "Repeated keyword: " + Array.from(dupes).join(", ") + "." });
  }
  const nameWords = new Set(words((drafts.ios_name || "") + " " + (drafts.ios_subtitle || "")));
  const repeated = Array.from(new Set(words(text))).filter(w => w.length > 2 && nameWords.has(w));
  if (repeated.length) {
    notes.push({ tip: true, text: "Already in your app name or subtitle: " + repeated.join(", ") + ". Those words are indexed already, so this space can hold other words." });
  }
  return notes;
}

function notesFor(field, text) {
  if (!text || !field.checks) return [];
  let notes = [];
  if (field.checks.includes("playTitle")) notes = notes.concat(playTitleNotes(text));
  if (field.checks.includes("keywords")) notes = notes.concat(keywordNotes(text));
  return notes;
}

function render() {
  tabs.forEach(t => t.setAttribute("aria-selected", String(t.dataset.store === store)));
  fieldsEl.replaceChildren();
  for (const field of STORES[store]) fieldsEl.appendChild(buildField(field));
  resetClear();
}

function buildField(field) {
  const wrap = document.createElement("section");
  wrap.className = "field";

  const head = document.createElement("div");
  head.className = "head";
  const label = document.createElement("label");
  label.htmlFor = field.id;
  label.textContent = field.label;
  const count = document.createElement("span");
  count.className = "count";
  head.append(label, count);

  const bar = document.createElement("div");
  bar.className = "bar";
  const fill = document.createElement("span");
  bar.appendChild(fill);

  const input = document.createElement("textarea");
  input.id = field.id;
  input.rows = field.tall ? 5 : 1;
  if (field.tall) input.classList.add("tall");
  input.spellcheck = true;
  input.value = drafts[field.id] || "";

  const row = document.createElement("div");
  row.className = "row";
  const hint = document.createElement("span");
  hint.className = "hint";
  hint.textContent = field.hint || "";
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "small";
  copy.textContent = "Copy";
  row.append(hint, copy);

  const notes = document.createElement("ul");
  notes.className = "notes";

  const fit = () => {
    input.style.height = "auto";
    const limit = field.tall ? 240 : 120;
    input.style.height = Math.min(limit, input.scrollHeight + 2) + "px";
  };

  const update = () => {
    const text = input.value;
    fit();
    const n = countChars(text);
    const state = n > field.max ? "over" : n >= field.max * NEAR ? "near" : "";
    count.textContent = n > field.max
      ? n + " / " + field.max + " (" + (n - field.max) + " over)"
      : n + " / " + field.max;
    count.className = "count" + (state ? " " + state : "");
    fill.className = state;
    fill.style.width = Math.min(100, (n / field.max) * 100) + "%";

    notes.replaceChildren();
    for (const note of notesFor(field, text)) {
      const li = document.createElement("li");
      if (note.tip) li.className = "tip";
      li.textContent = note.text;
      notes.appendChild(li);
    }
  };

  input.addEventListener("input", () => {
    drafts[field.id] = input.value;
    update();
    if (field.id === "ios_name" || field.id === "ios_subtitle") refreshKeywords();
    scheduleSave();
  });

  copy.addEventListener("click", async () => {
    const ok = await copyText(input.value);
    copy.textContent = ok ? "Copied" : "Select and copy";
    setTimeout(() => { copy.textContent = "Copy"; }, 1400);
  });

  wrap.append(head, bar, input, row, notes);
  wrap._update = update;
  update();
  requestAnimationFrame(fit);
  return wrap;
}

function refreshKeywords() {
  const el = document.getElementById("ios_keywords");
  if (el && el.closest(".field")._update) el.closest(".field")._update();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    helper.remove();
    return ok;
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY_DRAFTS, JSON.stringify(drafts));
      savedEl.textContent = "Saved on this computer";
    } catch (e) {
      savedEl.textContent = "Could not save the draft";
    }
  }, 250);
}

function resetClear() {
  clearTimeout(clearTimer);
  clearBtn.classList.remove("armed");
  clearBtn.textContent = store === "play" ? "Clear Google Play fields" : "Clear App Store fields";
}

clearBtn.addEventListener("click", () => {
  if (!clearBtn.classList.contains("armed")) {
    clearBtn.classList.add("armed");
    clearBtn.textContent = "Click again to clear";
    clearTimer = setTimeout(resetClear, 3000);
    return;
  }
  for (const field of STORES[store]) delete drafts[field.id];
  try { localStorage.setItem(KEY_DRAFTS, JSON.stringify(drafts)); } catch (e) { /* ignore */ }
  render();
});

tabs.forEach(tab => tab.addEventListener("click", () => {
  store = tab.dataset.store;
  try { localStorage.setItem(KEY_STORE, store); } catch (e) { /* ignore */ }
  render();
  const first = fieldsEl.querySelector("textarea");
  if (first) first.focus();
}));

render();
const firstField = fieldsEl.querySelector("textarea");
if (firstField) firstField.focus();
