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
  event.target.reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
});

document.getElementById("summary-button").addEventListener("click", renderSummary);

renderEntries();
