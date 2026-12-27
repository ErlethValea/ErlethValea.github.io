/* Nawyki — habit tracker: kolory nawyków, lista dnia, kalendarz miesięczny (jak w telefonie),
   wykres kołowy progresu. Stan zapisywany w localStorage ("habits-v1"). */
const HABIT_COLORS = [
  { name: "Burgund", value: "#8E4454" },
  { name: "Róż", value: "#CF7F97" },
  { name: "Szałwia", value: "#8C9A7B" },
  { name: "Błękit", value: "#7C93A8" },
  { name: "Miód", value: "#C69A55" },
  { name: "Lawenda", value: "#9A8BB3" },
  { name: "Koral", value: "#D98A6A" },
  { name: "Mięta", value: "#6FA39A" }
];

let habitsState = load("habits-v1", { habits: [], log: {} });
if (!habitsState || !Array.isArray(habitsState.habits)) habitsState = { habits: [], log: {} };
if (!habitsState.log) habitsState.log = {};

let habitsView = new Date();    // miesiąc pokazany w kalendarzu (dowolna data w tym miesiącu)
let selectedDay = new Date();   // dzień wybrany w kalendarzu (lista pod kalendarzem)
let editingHabitId = null;
let editHabitColor = null;
let newHabitColor = HABIT_COLORS[0].value;

function hbDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function hbColor(habit, index) {
  return habit.color || HABIT_COLORS[index % HABIT_COLORS.length].value;
}

function hbIsDone(habitId, date) {
  const log = habitsState.log[habitId];
  return !!(log && log[hbDateKey(date)]);
}

function hbToggle(habitId, date) {
  const key = hbDateKey(date);
  const log = habitsState.log[habitId] || (habitsState.log[habitId] = {});
  if (log[key]) delete log[key]; else log[key] = true;
  if (!Object.keys(log).length) delete habitsState.log[habitId];
  store("habits-v1", habitsState);
  render();
}

function hbStreak(habitId) {
  const log = habitsState.log[habitId] || {};
  const d = new Date();
  if (!log[hbDateKey(d)]) d.setDate(d.getDate() - 1);   // seria liczona do wczoraj, jeśli dziś jeszcze nie odhaczone
  let streak = 0;
  while (log[hbDateKey(d)]) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

function hbDeleteBtn(habit) {
  let armed = false, timer = null;
  const b = h("button", { cls: "habit-mini habit-del", type: "button", "aria-label": "Usuń nawyk " + habit.name }, "✕");
  b.addEventListener("click", () => {
    if (!armed) {
      armed = true;
      b.textContent = "Na pewno?";
      b.classList.add("armed");
      timer = setTimeout(() => { armed = false; b.textContent = "✕"; b.classList.remove("armed"); }, 2500);
      return;
    }
    clearTimeout(timer);
    habitsState.habits = habitsState.habits.filter(x => x.id !== habit.id);
    delete habitsState.log[habit.id];
    store("habits-v1", habitsState);
    if (editingHabitId === habit.id) editingHabitId = null;
    render();
  });
  return b;
}

function hbTodayCountText(done, total) {
  return done + " z " + total + " zrobione";
}

/* rząd kolorowych kółek do wyboru koloru nawyku */
function hbSwatches(selected, onPick) {
  const row = h("div", { cls: "habit-swatches" });
  HABIT_COLORS.forEach(c => {
    const on = c.value === selected;
    const b = h("button", {
      cls: "habit-swatch" + (on ? " on" : ""),
      type: "button",
      title: c.name,
      "aria-label": "Kolor: " + c.name,
      "aria-pressed": on ? "true" : "false",
      style: "background:" + c.value
    });
    b.addEventListener("click", () => {
      row.querySelectorAll(".habit-swatch").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("on");
      b.setAttribute("aria-pressed", "true");
      onPick(c.value);
    });
    row.append(b);
  });
  return row;
}

function renderHabits(m) {
  const today = new Date();
  const todayKey = hbDateKey(today);
  const y = habitsView.getFullYear(), mo = habitsView.getMonth();
  const daysInMonth = new Date(y, mo + 1, 0).getDate();
  const monthLabel = habitsView.toLocaleDateString("pl-PL", { month: "long", year: "numeric" });

  /* --- dodawanie nawyku (z wyborem koloru) --- */
  const nameIn = h("input", { cls: "line", type: "text", placeholder: "Nazwa nawyku (np. Szklanka wody)", "aria-label": "Nazwa nowego nawyku" });
  const addBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
    const name = nameIn.value.trim();
    if (!name) { setStatus("Podaj nazwę nawyku"); return; }
    habitsState.habits.push({ id: "h" + Date.now(), name, color: newHabitColor, created: Date.now() });
    const ci = HABIT_COLORS.findIndex(c => c.value === newHabitColor);
    newHabitColor = HABIT_COLORS[(ci + 1) % HABIT_COLORS.length].value;   // następny domyślny kolor
    store("habits-v1", habitsState);
    render(); setStatus("Dodano nawyk ✓");
  } } }, "Dodaj nawyk");
  nameIn.addEventListener("keydown", e => { if (e.key === "Enter") addBtn.click(); });

  m.append(h("section", { cls: "box habit-add" },
    nameIn,
    h("div", { cls: "habit-color-pick" },
      h("span", { cls: "habit-color-label" }, "Kolor"),
      hbSwatches(newHabitColor, v => { newHabitColor = v; })
    ),
    h("div", { cls: "row" }, addBtn)
  ));

  if (!habitsState.habits.length) {
    m.append(h("p", { cls: "empty" }, "Jeszcze nie masz nawyków. Dodaj pierwszy i odhaczaj dzień po dniu."));
    return;
  }

  /* --- wybrany dzień: lista nawyków do odhaczania --- */
  const day = selectedDay || today;
  const dayKey = hbDateKey(day);
  const isTodaySel = dayKey === todayKey;
  const dayLabel = isTodaySel ? "Dziś" : day.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });

  const dayList = h("div", { cls: "habit-today" });
  let doneDay = 0;
  habitsState.habits.forEach((habit, i) => {
    const color = hbColor(habit, i);
    const done = hbIsDone(habit.id, day);
    if (done) doneDay++;

    const row = h("div", { cls: "habit-row" + (editingHabitId === habit.id ? " editing" : ""), style: "--hc:" + color });
    if (editingHabitId === habit.id) {
      const inp = h("input", { cls: "habit-edit-in", type: "text", "aria-label": "Nazwa nawyku" });
      inp.value = habit.name;
      const save = () => {
        const v = inp.value.trim();
        if (!v) { setStatus("Nazwa nie może być pusta"); return; }
        habit.name = v;
        habit.color = editHabitColor || color;
        editingHabitId = null;
        store("habits-v1", habitsState); render(); setStatus("Zapisano zmiany ✓");
      };
      inp.addEventListener("keydown", e => { if (e.key === "Enter") save(); });
      row.append(h("div", { cls: "habit-edit" },
        inp,
        h("div", { cls: "habit-color-pick" },
          h("span", { cls: "habit-color-label" }, "Kolor"),
          hbSwatches(editHabitColor || color, v => { editHabitColor = v; })
        ),
        h("div", { cls: "row" },
          h("button", { cls: "habit-mini", type: "button", on: { click: () => { editingHabitId = null; render(); } } }, "Anuluj"),
          h("button", { cls: "habit-mini", type: "button", on: { click: save } }, "Zapisz")
        )
      ));
    } else {
      const check = h("button", { cls: "habit-check" + (done ? " done" : ""), type: "button", "aria-pressed": done ? "true" : "false" },
        h("span", { cls: "habit-check-box", "aria-hidden": "true" }, done ? "✓" : ""),
        h("span", { cls: "habit-check-name" }, habit.name)
      );
      check.addEventListener("click", () => hbToggle(habit.id, day));
      row.append(check,
        h("button", { cls: "habit-mini", type: "button", "aria-label": "Edytuj nawyk " + habit.name, on: { click: () => { editingHabitId = habit.id; editHabitColor = color; render(); } } }, "✎"),
        hbDeleteBtn(habit)
      );
    }
    dayList.append(row);
  });

  m.append(h("section", { cls: "box habit-today-box" },
    h("div", { cls: "habit-today-head" },
      h("h3", {}, dayLabel),
      h("span", { cls: "habit-today-meta" },
        h("span", { cls: "habit-today-count" }, hbTodayCountText(doneDay, habitsState.habits.length)),
        !isTodaySel ? h("button", { cls: "habit-mini", type: "button", on: { click: () => { selectedDay = new Date(); habitsView = new Date(); render(); } } }, "Dziś") : null
      )
    ),
    dayList
  ));

  /* --- kalendarz miesięczny jak w telefonie (Pn–Nd) --- */
  const goMonth = (ny, nm) => {
    habitsView = new Date(ny, nm, 1);
    const now = new Date();
    selectedDay = (habitsView.getFullYear() === now.getFullYear() && habitsView.getMonth() === now.getMonth())
      ? now : new Date(ny, nm, 1);
    render();
  };

  const nav = h("div", { cls: "habit-nav" },
    h("button", { cls: "habit-mini", type: "button", "aria-label": "Poprzedni miesiąc", on: { click: () => goMonth(y, mo - 1) } }, "‹"),
    h("span", { cls: "habit-month" }, monthLabel),
    h("button", { cls: "habit-mini", type: "button", "aria-label": "Następny miesiąc", on: { click: () => goMonth(y, mo + 1) } }, "›"),
    h("button", { cls: "habit-mini habit-today-btn", type: "button", on: { click: () => { habitsView = new Date(); selectedDay = new Date(); render(); } } }, "Dziś")
  );

  const cal = h("div", { cls: "habit-cal" });
  ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"].forEach(d => cal.append(h("div", { cls: "habit-cal-head" }, d)));

  const firstIdx = (new Date(y, mo, 1).getDay() + 6) % 7;   // poniedziałek = 0
  for (let i = 0; i < firstIdx; i++) cal.append(h("div", { cls: "habit-cal-empty" }));

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, mo, d);
    const key = hbDateKey(date);
    const isToday = key === todayKey;
    const isSel = key === dayKey;
    const future = date > today && !isToday;

    const dots = h("div", { cls: "habit-dots" });
    habitsState.habits.forEach((habit, i) => {
      if (hbIsDone(habit.id, date)) {
        dots.append(h("span", { cls: "habit-dot", style: "background:" + hbColor(habit, i), title: habit.name }));
      }
    });

    const props = {
      cls: "habit-day" + (isToday ? " today" : "") + (isSel ? " selected" : "") + (future ? " future" : ""),
      type: "button",
      "aria-label": d + " " + monthLabel + (isToday ? " (dziś)" : ""),
      "aria-pressed": isSel ? "true" : "false"
    };
    if (future) props.disabled = "disabled";

    const cell = h("button", props, h("span", { cls: "habit-day-num" }, String(d)), dots);
    if (!future) cell.addEventListener("click", () => { selectedDay = date; render(); });
    cal.append(cell);
  }

  m.append(h("section", { cls: "box habit-month-box" },
    nav,
    cal
  ));

  /* --- wykres kołowy progresu (miesiąc) + legenda --- */
  const prefix = y + "-" + String(mo + 1).padStart(2, "0") + "-";
  const items = habitsState.habits.map((habit, i) => {
    const log = habitsState.log[habit.id] || {};
    const count = Object.keys(log).filter(k => k.startsWith(prefix)).length;
    return { name: habit.name, color: hbColor(habit, i), count };
  });
  const totalDone = items.reduce((s, it) => s + it.count, 0);
  const maxTotal = items.length * daysInMonth;
  const pct = maxTotal ? Math.round(totalDone / maxTotal * 100) : 0;

  let acc = 0;
  const stops = [];
  items.forEach(it => {
    if (!it.count) return;
    const from = acc / totalDone * 100;
    acc += it.count;
    const to = acc / totalDone * 100;
    stops.push(it.color + " " + from.toFixed(2) + "% " + to.toFixed(2) + "%");
  });

  const donut = h("div", { cls: "habit-donut" });
  donut.style.background = totalDone
    ? "conic-gradient(" + stops.join(", ") + ")"
    : "conic-gradient(var(--burgundy-hair) 0 100%)";
  donut.append(h("div", { cls: "habit-donut-hole" },
    h("span", { cls: "habit-donut-pct" }, pct + "%"),
    h("span", { cls: "habit-donut-label" }, totalDone + " / " + maxTotal + " ✓")
  ));

  const legend = h("ul", { cls: "habit-legend" });
  items.forEach(it => {
    legend.append(h("li", {},
      h("span", { cls: "habit-legend-dot", style: "background:" + it.color }),
      h("span", { cls: "habit-legend-name" }, it.name),
      h("span", { cls: "habit-legend-val" }, it.count + "/" + daysInMonth + " · " + Math.round(it.count / daysInMonth * 100) + "%")
    ));
  });

  m.append(h("section", { cls: "box habit-chart-box" },
    h("h3", { cls: "habit-chart-title" }, "Postęp · " + monthLabel),
    h("div", { cls: "habit-chart" }, donut, legend)
  ));
}
