import os
import re
import sqlite3
from collections import Counter
from datetime import date, datetime, timedelta

from flask import Flask, redirect, render_template, request, url_for

app = Flask(__name__)
DATABASE = os.path.join(os.path.dirname(__file__), "tracker.db")


class Entry:
    def __init__(self, entry_date, antecedent, behavior, consequence,
                 note="", entry_id=None, is_sample=False):
        self.id = entry_id
        self.date = entry_date
        self.antecedent = antecedent.strip()
        self.behavior = behavior.strip()
        self.consequence = consequence.strip()
        self.note = note.strip()
        self.is_sample = is_sample

    def is_valid(self):
        if not (self.antecedent and self.behavior and self.consequence):
            return False
        try:
            datetime.strptime(self.date, "%Y-%m-%d")
        except ValueError:
            return False
        return True

    def pretty_date(self):
        return datetime.strptime(self.date, "%Y-%m-%d").strftime("%b %d, %Y")


SAMPLE_ENTRIES = [
    ("2026-12-15", "Asked to start homework right after dinner",
     "Pushed the worksheet away and left the table",
     "Given a ten minute break, then came back and started",
     "Break seemed to help more than repeating the request."),
    ("2026-12-16", "Loud vacuum started in the next room",
     "Covered ears and paced near the door",
     "Moved to a quieter room with headphones",
     "Settled within a few minutes once it was quiet."),
    ("2026-12-17", "Transition from tablet time to getting ready for bed",
     "Argued and kept restarting the video",
     "Used a visual timer for the last five minutes",
     "Timer warning made the switch smoother than usual."),
    ("2026-12-18", "Asked to start homework right after dinner",
     "Said no and put head down on the table",
     "Offered a choice of which subject to start with",
     "Chose math and finished without more pushback."),
    ("2026-12-19", "Crowded grocery store with bright lights",
     "Became quiet and stopped answering questions",
     "Stepped outside for fresh air together",
     "Talking again after a short break outside."),
    ("2026-12-20", "Transition from tablet time to dinner",
     "Raised voice and refused to put the tablet down",
     "Used a visual timer for the last five minutes",
     "Second time the timer helped with this transition."),
]


class Tracker:
    def __init__(self, database):
        self.database = database
        self._create_table()
        self._seed_samples()

    def _connect(self):
        return sqlite3.connect(self.database)

    def _create_table(self):
        with self._connect() as db:
            db.execute(
                """CREATE TABLE IF NOT EXISTS entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    antecedent TEXT NOT NULL,
                    behavior TEXT NOT NULL,
                    consequence TEXT NOT NULL,
                    note TEXT DEFAULT '',
                    is_sample INTEGER DEFAULT 0
                )"""
            )

    def _seed_samples(self):
        with self._connect() as db:
            count = db.execute("SELECT COUNT(*) FROM entries").fetchone()[0]
            if count == 0:
                for sample in SAMPLE_ENTRIES:
                    db.execute(
                        "INSERT INTO entries (date, antecedent, behavior,"
                        " consequence, note, is_sample)"
                        " VALUES (?, ?, ?, ?, ?, 1)",
                        sample,
                    )

    def add(self, entry):
        with self._connect() as db:
            db.execute(
                "INSERT INTO entries (date, antecedent, behavior,"
                " consequence, note, is_sample) VALUES (?, ?, ?, ?, ?, ?)",
                (entry.date, entry.antecedent, entry.behavior,
                 entry.consequence, entry.note, int(entry.is_sample)),
            )

    def delete(self, entry_id):
        with self._connect() as db:
            db.execute("DELETE FROM entries WHERE id = ?", (entry_id,))

    def all_entries(self):
        with self._connect() as db:
            rows = db.execute(
                "SELECT id, date, antecedent, behavior, consequence,"
                " note, is_sample FROM entries"
                " ORDER BY date DESC, id DESC"
            ).fetchall()
        return [
            Entry(row[1], row[2], row[3], row[4], row[5],
                  entry_id=row[0], is_sample=bool(row[6]))
            for row in rows
        ]


tracker = Tracker(DATABASE)

STOP_WORDS = {
    "the", "a", "an", "and", "or", "to", "of", "in", "on", "with",
    "was", "were", "is", "it", "for", "then", "after", "before",
    "right", "from", "into", "at", "by", "had", "has", "have",
    "used", "given", "offered", "asked", "kept", "came", "went",
    "seemed", "more", "than", "last", "five", "minutes", "minute",
}


def common_words(texts):
    words = []
    for text in texts:
        for word in re.findall(r"[a-z]+", text.lower()):
            if word not in STOP_WORDS and len(word) > 3:
                words.append(word)
    return Counter(words).most_common()


class Summary:
    def __init__(self, entries):
        self.entries = entries

    def build(self):
        if len(self.entries) < 2:
            return {
                "patterns": [
                    "There is not quite enough logged yet to spot a "
                    "pattern. A few more entries will make this more "
                    "useful."
                ],
                "discussion": [
                    "What situations feel most important to keep "
                    "logging right now?",
                    "Is there a time of day that feels harder than "
                    "others?",
                ],
                "count": len(self.entries),
            }

        patterns = []
        antecedents = common_words([e.antecedent for e in self.entries])
        consequences = common_words([e.consequence for e in self.entries])
        behaviors = common_words([e.behavior for e in self.entries])

        repeated = [word for word, count in antecedents if count >= 2]
        if repeated:
            patterns.append(
                "A few entries seem to start in similar situations, "
                "with words like \"" + repeated[0] + "\" showing up "
                "more than once before the behavior. It may be worth "
                "watching whether that kind of moment tends to come "
                "first."
            )

        helpful = [word for word, count in consequences if count >= 2]
        if helpful:
            patterns.append(
                "After the behavior, words like \"" + helpful[0] +
                "\" appear in more than one entry. That might point "
                "to a response that has been part of calmer endings, "
                "though the notes alone cannot prove it."
            )

        if not patterns and behaviors:
            patterns.append(
                "The behaviors logged so far look varied, with no "
                "single situation standing out yet. Keeping the "
                "antecedent notes specific may make patterns easier "
                "to notice over time."
            )

        weekdays = Counter(
            datetime.strptime(e.date, "%Y-%m-%d").strftime("%A")
            for e in self.entries
        )
        busiest_day, busiest_count = weekdays.most_common(1)[0]
        if busiest_count >= 3 and len(patterns) < 2:
            patterns.append(
                "Several entries fall on a " + busiest_day + ". That "
                "could be coincidence, but it may be worth noticing "
                "what those days have in common."
            )

        return {
            "patterns": patterns[:2],
            "discussion": [
                "Which of these moments felt hardest, and what was "
                "happening right before it?",
                "Is there a response after the behavior that seemed "
                "to help things settle, and could it be tried earlier "
                "next time?",
            ],
            "count": len(self.entries),
        }


BEFORE_THREADS = [
    ("Noise / crowds",
     ["loud", "noise", "vacuum", "crowded", "crowd", "bright", "lights"]),
    ("Change / transition",
     ["transition", "change", "surprise", "switch", "tablet", "bed"]),
    ("A request or task",
     ["homework", "asked", "start", "request", "worksheet", "task"]),
    ("Calm start / warning",
     ["warning", "timer", "choice", "calm", "break", "headphones"]),
]


def before_thread(antecedent):
    text = antecedent.lower()
    for name, words in BEFORE_THREADS:
        if any(word in text for word in words):
            return name
    return "Something else"


def build_chart(entries):
    counts = Counter(e.date for e in entries)
    sample_counts = Counter(e.date for e in entries if e.is_sample)
    if entries:
        days = [datetime.strptime(e.date, "%Y-%m-%d").date()
                for e in entries]
        first = min(days) - timedelta(days=min(days).weekday())
        last = max(days) + timedelta(days=6 - max(days).weekday())
        if (last - first).days > 69:
            first = last - timedelta(days=69)
            first = first - timedelta(days=first.weekday())
    else:
        today = date.today()
        first = today - timedelta(days=today.weekday())
        last = first + timedelta(days=13)

    weeks = []
    day = first
    while day <= last:
        week = []
        for _ in range(7):
            key = day.isoformat()
            count = counts.get(key, 0)
            sample = sample_counts.get(key, 0)
            if count == 0:
                kind = "empty"
            elif sample == count:
                kind = "sample"
            else:
                kind = "own"
            if count >= 3:
                kind = kind + " strong"
            week.append({
                "date": key,
                "day": day.day,
                "count": count,
                "kind": kind,
                "label": day.strftime("%a, %b %d, %Y"),
            })
            day = day + timedelta(days=1)
        weeks.append(week)

    thread_counts = Counter(before_thread(e.antecedent) for e in entries)
    names = [name for name, words in BEFORE_THREADS] + ["Something else"]
    biggest = max([thread_counts.get(name, 0) for name in names] + [1])
    threads = [{
        "name": name,
        "count": thread_counts.get(name, 0),
        "width": round(thread_counts.get(name, 0) / biggest * 100),
    } for name in names]

    total = len(entries)
    if total == 0:
        read = "No moments logged yet. The chart will fill in as entries are added."
    else:
        top = max(thread_counts.values())
        leaders = [name for name in names if thread_counts.get(name, 0) == top]
        if len(leaders) > 1:
            read = (str(total) + " moments logged. " + str(len(leaders)) +
                    " before threads are tied at " + str(top) +
                    " each, so no single thread stands out yet.")
        else:
            read = (str(total) + " moments logged. " + leaders[0] +
                    " shows up most often before the behavior, " +
                    str(top) + " times so far.")
    return {"weeks": weeks, "threads": threads, "read": read, "total": total}


def render_page(summary=None, error=None):
    entries = tracker.all_entries()
    return render_template(
        "index.html",
        entries=entries,
        today=date.today().isoformat(),
        summary=summary,
        error=error,
        chart=build_chart(entries),
    )


@app.route("/")
def index():
    return render_page()


@app.route("/add", methods=["POST"])
def add_entry():
    entry = Entry(
        request.form.get("date", ""),
        request.form.get("antecedent", ""),
        request.form.get("behavior", ""),
        request.form.get("consequence", ""),
        request.form.get("note", ""),
    )
    if not entry.is_valid():
        return render_page(
            error="Please fill in the date, antecedent, behavior, "
                  "and consequence."
        )
    tracker.add(entry)
    return redirect(url_for("index"))


@app.route("/delete/<int:entry_id>", methods=["POST"])
def delete_entry(entry_id):
    tracker.delete(entry_id)
    return redirect(url_for("index"))


@app.route("/summary", methods=["POST"])
def ai_summary():
    summary = Summary(tracker.all_entries()).build()
    return render_page(summary=summary)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
