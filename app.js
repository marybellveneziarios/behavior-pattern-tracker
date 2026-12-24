const STORAGE_KEY = "behavioral-pattern-tracker-entries";

const SAMPLE_ENTRIES = [
  {
    id: "sample-1",
    date: "2026-12-15",
    antecedent: "Asked to start homework right after dinner",
    behavior: "Pushed the worksheet away and left the table",
    consequence: "Given a ten minute break, then came back and started",
    note: "Break seemed to help more than repeating the request.",
    isSample: true
  },
  {
    id: "sample-2",
    date: "2026-12-16",
    antecedent: "Loud vacuum started in the next room",
    behavior: "Covered ears and paced near the door",
    consequence: "Moved to a quieter room with headphones",
    note: "Settled within a few minutes once it was quiet.",
    isSample: true
  },
  {
    id: "sample-3",
    date: "2026-12-17",
    antecedent: "Transition from tablet time to getting ready for bed",
    behavior: "Argued and kept restarting the video",
    consequence: "Used a visual timer for the last five minutes",
    note: "Timer warning made the switch smoother than usual.",
    isSample: true
  },
  {
    id: "sample-4",
    date: "2026-12-18",
    antecedent: "Asked to start homework right after dinner",
    behavior: "Said no and put head down on the table",
    consequence: "Offered a choice of which subject to start with",
    note: "Chose math and finished without more pushback.",
    isSample: true
  },
  {
    id: "sample-5",
    date: "2026-12-19",
    antecedent: "Crowded grocery store with bright lights",
    behavior: "Became quiet and stopped answering questions",
    consequence: "Stepped outside for fresh air together",
    note: "Talking again after a short break outside.",
    isSample: true
  },
  {
    id: "sample-6",
    date: "2026-12-20",
    antecedent: "Transition from tablet time to dinner",
    behavior: "Raised voice and refused to put the tablet down",
    consequence: "Used a visual timer for the last five minutes",
    note: "Second time the timer helped with this transition.",
    isSample: true
  }
];

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "to", "of", "in", "on", "with",
  "was", "were", "is", "it", "for", "then", "after", "before",
  "right", "from", "into", "at", "by", "had", "has", "have",
  "used", "given", "offered", "asked", "kept", "came", "went",
  "seemed", "more", "than", "last", "five", "minutes", "minute"
]);

const THEME_KEY = "behavioral-pattern-tracker-theme";

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
    button.setAttribute(
      "aria-pressed",
      button.getAttribute("data-theme-choice") === theme ? "true" : "false"
    );
  });
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    return;
  }
}

function startThemeToggle() {
  let theme = "light";
  try {
    theme = localStorage.getItem(THEME_KEY) || "light";
  } catch (error) {
    theme = "light";
  }
  setTheme(theme === "dark" ? "dark" : "light");
  document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
    button.addEventListener("click", function () {
      setTheme(button.getAttribute("data-theme-choice"));
    });
  });
}

let entries = loadEntries();

function loadEntries() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    return SAMPLE_ENTRIES.slice();
  }
  return SAMPLE_ENTRIES.slice();
}

function saveEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    return;
  }
}

function sortedEntries() {
  return entries.slice().sort(function (a, b) {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return String(b.id).localeCompare(String(a.id));
  });
}

function prettyDate(value) {
  const parts = value.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

const BEFORE_THREADS = [
  ["Noise / crowds",
   ["loud", "noise", "vacuum", "crowded", "crowd", "bright", "lights"]],
  ["Change / transition",
   ["transition", "change", "surprise", "switch", "tablet", "bed"]],
  ["A request or task",
   ["homework", "asked", "start", "request", "worksheet", "task"]],
  ["Calm start / warning",
   ["warning", "timer", "choice", "calm", "break", "headphones"]]
];

function beforeThread(antecedent) {
  const text = antecedent.toLowerCase();
  for (const pair of BEFORE_THREADS) {
    if (pair[1].some(function (word) { return text.includes(word); })) {
      return pair[0];
    }
  }
  return "Something else";
}

function parseDay(value) {
  const parts = value.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function dayKey(day) {
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return day.getFullYear() + "-" + month + "-" + date;
}

function renderChart() {
  const counts = {};
  const sampleCounts = {};
  entries.forEach(function (entry) {
    counts[entry.date] = (counts[entry.date] || 0) + 1;
    if (entry.isSample) {
      sampleCounts[entry.date] = (sampleCounts[entry.date] || 0) + 1;
    }
  });

  let first;
  let last;
  if (entries.length > 0) {
    const days = entries.map(function (e) { return parseDay(e.date); });
    const min = new Date(Math.min.apply(null, days));
    const max = new Date(Math.max.apply(null, days));
    first = new Date(min);
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    last = new Date(max);
    last.setDate(last.getDate() + (6 - ((last.getDay() + 6) % 7)));
    if ((last - first) / 86400000 > 69) {
      first = new Date(last);
      first.setDate(first.getDate() - 69);
      first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    }
  } else {
    first = new Date();
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    last = new Date(first);
    last.setDate(last.getDate() + 13);
  }

  const heatmap = document.getElementById("heatmap");
  heatmap.innerHTML = "";
  const day = new Date(first);
  while (day <= last) {
    const week = document.createElement("div");
    week.className = "heatmap-week";
    for (let i = 0; i < 7; i++) {
      const key = dayKey(day);
      const count = counts[key] || 0;
      const sample = sampleCounts[key] || 0;
      const button = document.createElement("button");
      button.type = "button";
      let kind = "empty";
      if (count > 0 && sample === count) {
        kind = "sample";
      } else if (count > 0) {
        kind = "own";
      }
      if (count >= 3) {
        kind = kind + " strong";
      }
      button.className = "heat-day " + kind;
      button.textContent = day.getDate();
      const label = day.toLocaleDateString("en-US", {
        weekday: "short", month: "short", day: "numeric", year: "numeric"
      });
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", label + ": " + count + " moments logged");
      button.addEventListener("click", function () {
        heatmap.querySelectorAll(".heat-day").forEach(function (other) {
          other.setAttribute("aria-pressed", "false");
        });
        button.setAttribute("aria-pressed", "true");
        document.getElementById("day-detail").textContent =
          count === 0
            ? label + ": nothing logged."
            : label + ": " + count + (count === 1 ? " moment" : " moments") + " logged.";
      });
      week.appendChild(button);
      day.setDate(day.getDate() + 1);
    }
    heatmap.appendChild(week);
  }

  const names = BEFORE_THREADS.map(function (pair) { return pair[0]; })
    .concat(["Something else"]);
  const threadCounts = {};
  entries.forEach(function (entry) {
    const name = beforeThread(entry.antecedent);
    threadCounts[name] = (threadCounts[name] || 0) + 1;
  });
  const biggest = Math.max.apply(null,
    names.map(function (name) { return threadCounts[name] || 0; }).concat([1]));
  const threadsBox = document.getElementById("before-threads");
  threadsBox.innerHTML = "";
  names.forEach(function (name) {
    const count = threadCounts[name] || 0;
    const row = document.createElement("div");
    row.className = "thread-row";
    const label = document.createElement("span");
    label.textContent = name;
    const track = document.createElement("span");
    track.className = "thread-track";
    const fill = document.createElement("span");
    fill.className = "thread-fill";
    fill.style.display = "block";
    fill.style.width = Math.round(count / biggest * 100) + "%";
    track.appendChild(fill);
    const number = document.createElement("span");
    number.className = "thread-count";
    number.textContent = count;
    row.appendChild(label);
    row.appendChild(track);
    row.appendChild(number);
    threadsBox.appendChild(row);
  });

  const total = entries.length;
  let read;
  if (total === 0) {
    read = "No moments logged yet. The chart will fill in as entries are added.";
  } else {
    const top = Math.max.apply(null, Object.values(threadCounts));
    const leaders = names.filter(function (name) {
      return (threadCounts[name] || 0) === top;
    });
    if (leaders.length > 1) {
      read = total + " moments logged. " + leaders.length +
        " before threads are tied at " + top +
        " each, so no single thread stands out yet.";
    } else {
      read = total + " moments logged. " + leaders[0] +
        " shows up most often before the behavior, " + top + " times so far.";
    }
  }
  document.getElementById("chart-read").textContent = read;
}

function renderEntries() {
  const list = document.getElementById("entries-list");
  list.innerHTML = "";
  const sorted = sortedEntries();
  if (sorted.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No entries yet. Add your first one above.";
    list.appendChild(empty);
    return;
  }
  sorted.forEach(function (entry) {
    const article = document.createElement("article");
    article.className = "entry";

    const top = document.createElement("div");
    top.className = "entry-top";
    const time = document.createElement("time");
    time.textContent = prettyDate(entry.date);
    top.appendChild(time);
    if (entry.isSample) {
      const badge = document.createElement("span");
      badge.className = "sample-badge";
      badge.textContent = "Sample";
      top.appendChild(badge);
    }
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete entry");
    deleteButton.addEventListener("click", function () {
      if (window.confirm("Delete this entry?")) {
        entries = entries.filter(function (item) {
          return item.id !== entry.id;
        });
        saveEntries();
        renderEntries();
        renderChart();
      }
    });
    top.appendChild(deleteButton);
    article.appendChild(top);

    [["Antecedent", entry.antecedent],
     ["Behavior", entry.behavior],
     ["Consequence", entry.consequence]].forEach(function (pair) {
      const paragraph = document.createElement("p");
      const label = document.createElement("strong");
      label.textContent = pair[0] + ":";
      paragraph.appendChild(label);
      paragraph.appendChild(document.createTextNode(" " + pair[1]));
      article.appendChild(paragraph);
    });

    if (entry.note) {
      const note = document.createElement("p");
      note.className = "entry-note";
      note.textContent = entry.note;
      article.appendChild(note);
    }

    list.appendChild(article);
  });
}

function commonWords(texts) {
  const counts = {};
  texts.forEach(function (text) {
    const words = text.toLowerCase().match(/[a-z]+/g) || [];
    words.forEach(function (word) {
      if (!STOP_WORDS.has(word) && word.length > 3) {
        counts[word] = (counts[word] || 0) + 1;
      }
    });
  });
  return Object.entries(counts).sort(function (a, b) {
    return b[1] - a[1];
  });
}

function buildSummary() {
  if (entries.length < 2) {
    return {
      patterns: [
        "There is not quite enough logged yet to spot a pattern. A few more entries will make this more useful."
      ],
      discussion: [
        "What situations feel most important to keep logging right now?",
        "Is there a time of day that feels harder than others?"
      ],
      count: entries.length
    };
  }

  const patterns = [];
  const antecedents = commonWords(entries.map(function (e) { return e.antecedent; }));
  const consequences = commonWords(entries.map(function (e) { return e.consequence; }));
  const behaviors = commonWords(entries.map(function (e) { return e.behavior; }));

  const repeated = antecedents.filter(function (pair) { return pair[1] >= 2; });
  if (repeated.length > 0) {
    patterns.push(
      "A few entries seem to start in similar situations, with words like \"" +
      repeated[0][0] +
      "\" showing up more than once before the behavior. It may be worth watching whether that kind of moment tends to come first."
    );
  }

  const helpful = consequences.filter(function (pair) { return pair[1] >= 2; });
  if (helpful.length > 0) {
    patterns.push(
      "After the behavior, words like \"" + helpful[0][0] +
      "\" appear in more than one entry. That might point to a response that has been part of calmer endings, though the notes alone cannot prove it."
    );
  }

  if (patterns.length === 0 && behaviors.length > 0) {
    patterns.push(
      "The behaviors logged so far look varied, with no single situation standing out yet. Keeping the antecedent notes specific may make patterns easier to notice over time."
    );
  }

  const weekdayCounts = {};
  entries.forEach(function (entry) {
    const parts = entry.date.split("-");
    const day = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      .toLocaleDateString("en-US", { weekday: "long" });
    weekdayCounts[day] = (weekdayCounts[day] || 0) + 1;
  });
  const busiest = Object.entries(weekdayCounts).sort(function (a, b) {
    return b[1] - a[1];
  })[0];
  if (busiest && busiest[1] >= 3 && patterns.length < 2) {
    patterns.push(
      "Several entries fall on a " + busiest[0] +
      ". That could be coincidence, but it may be worth noticing what those days have in common."
    );
  }

  return {
    patterns: patterns.slice(0, 2),
    discussion: [
      "Which of these moments felt hardest, and what was happening right before it?",
      "Is there a response after the behavior that seemed to help things settle, and could it be tried earlier next time?"
    ],
    count: entries.length
  };
}

function renderSummary() {
  const summary = buildSummary();
  document.getElementById("summary-count").textContent =
    "Based on " + summary.count + " entries";
  const patternsBox = document.getElementById("summary-patterns");
  patternsBox.innerHTML = "";
  summary.patterns.forEach(function (pattern) {
    const paragraph = document.createElement("p");
    paragraph.textContent = pattern;
    patternsBox.appendChild(paragraph);
  });
  const discussionList = document.getElementById("summary-discussion");
  discussionList.innerHTML = "";
  summary.discussion.forEach(function (point) {
    const item = document.createElement("li");
    item.textContent = point;
    discussionList.appendChild(item);
  });
  document.getElementById("summary-result").hidden = false;
}

document.getElementById("date").value = new Date().toISOString().slice(0, 10);

document.getElementById("entry-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const entry = {
    id: "entry-" + Date.now(),
    date: document.getElementById("date").value,
    antecedent: document.getElementById("antecedent").value.trim(),
    behavior: document.getElementById("behavior").value.trim(),
    consequence: document.getElementById("consequence").value.trim(),
    note: document.getElementById("note").value.trim(),
    isSample: false
  };
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(entry.date);
  if (!validDate || !entry.antecedent || !entry.behavior || !entry.consequence) {
    document.getElementById("form-error").hidden = false;
    return;
  }
  document.getElementById("form-error").hidden = true;
  entries.push(entry);
  saveEntries();
  renderEntries();
  renderChart();
  event.target.reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
});

document.getElementById("summary-button").addEventListener("click", renderSummary);

renderEntries();
renderChart();
startThemeToggle();
