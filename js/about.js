// About page: computes show stats from EPISODES_DATA (loaded before this script).
// Keep CATEGORY_RULES in sync with js/app.js.

const CATEGORY_RULES = [
  { pattern: /^full show/i, category: "FULL SHOW" },
  { pattern: /second date update classics/i, category: "2nd Date Classics" },
  { pattern: /second date update update/i, category: "2nd Date UPDATE" },
  { pattern: /second date update/i, category: "2nd Date Update" },
  { pattern: /awkward tuesday/i, category: "Awkward Tuesday" },
  { pattern: /awkward thursday/i, category: "Awkward Thursday" },
  { pattern: /textual healing/i, category: "Textual Healing" },
  { pattern: /closure call/i, category: "Closure Call" },
  { pattern: /blind love is\?/i, category: "Blind Love Is?" },
  { pattern: /say yes to the ex/i, category: "Say Yes To The Ex" },
  { pattern: /phone tap/i, category: "Phone Tap" },
  { pattern: /brooke breaks you up/i, category: "Brooke Breaks You Up" },
  { pattern: /alexis asks you out/i, category: "Alexis Asks You Out" },
  { pattern: /loser lines/i, category: "Loser Line" }
];

function getCategory(title) {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(title)) {
      return rule.category;
    }
  }
  return "Other Segments";
}

function formatLongDate(dateStr) {
  if (!dateStr) {
    return "—";
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return "—";
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function renderStats() {
  const data = Array.isArray(window.EPISODES_DATA) ? window.EPISODES_DATA : [];
  const sorted = [...data].sort((a, b) => new Date(a.pub_date) - new Date(b.pub_date));
  const totalSeconds = data.reduce((sum, ep) => sum + (parseInt(ep.duration, 10) || 0), 0);

  const set = (id, text) => {
    const el = document.querySelector(`#${id}`);
    if (el) {
      el.textContent = text;
    }
  };
  set("statEpisodes", data.length.toLocaleString());
  set("statHours", Math.floor(totalSeconds / 3600).toLocaleString());
  set("statFirst", sorted.length ? formatLongDate(sorted[0].pub_date) : "—");
  set("statLatest", sorted.length ? formatLongDate(sorted.at(-1).pub_date) : "—");

  const counts = new Map();
  for (const ep of data) {
    const cat = getCategory(ep.title || "");
    counts.set(cat, (counts.get(cat) || 0) + 1);
  }
  const segments = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  const list = document.querySelector("#segmentList");
  if (list) {
    list.textContent = "";
    for (const [name, count] of segments) {
      const li = document.createElement("li");
      const nameSpan = document.createElement("span");
      nameSpan.className = "seg-name";
      nameSpan.textContent = name;
      const countSpan = document.createElement("span");
      countSpan.className = "seg-count";
      countSpan.textContent = `${count.toLocaleString()} ep${count === 1 ? "" : "s"}`;
      li.append(nameSpan, countSpan);
      list.append(li);
    }
  }
}

renderStats();
