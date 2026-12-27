// 1. Clock
function updateClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const h = now.getHours();
  document.getElementById("greet").textContent = h < 12 ? "Dzień dobry" : h < 18 ? "Spokojnego popołudnia" : "Dobry wieczór";
}
updateClock(); setInterval(updateClock, 10000);

// 2. Calendar
(function() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  document.getElementById("cal-head").textContent = now.toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
  const grid = document.getElementById("cal-grid");
  ["Pn","Wt","Śr","Cz","Pt","So","Nd"].forEach(d => {
    const el = document.createElement("div"); el.className = "cal-day hdr"; el.textContent = d; grid.append(el);
  });
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  for (let i = 0; i < first; i++) grid.append(document.createElement("div"));
  for (let d = 1; d <= days; d++) {
    const el = document.createElement("div");
    el.className = "cal-day" + (d === today ? " today" : "");
    el.textContent = d;
    grid.append(el);
  }
})();

// 3. Year Progress
(function() {
  const now = new Date(), y = now.getFullYear();
  const start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1);
  const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const left = Math.ceil((end - now) / 86400000);
  document.getElementById("year-label").textContent = "Rok " + y + ": " + pct.toFixed(1) + "%";
  document.getElementById("year-bar").style.width = pct.toFixed(1) + "%";
  document.getElementById("year-left").textContent = "Zostało " + left + " dni";
})();

// 4. Timer
let sec = 15 * 60, tid = null;
function drawTimer() {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  document.getElementById("timer").textContent = m + ":" + s;
}
document.getElementById("t-start").onclick = function() {
  if (tid) { clearInterval(tid); tid = null; this.textContent = "Start"; return; }
  this.textContent = "Pauza";
  tid = setInterval(() => { if (sec > 0) { sec--; drawTimer(); } else { clearInterval(tid); tid = null; } }, 1000);
};
document.getElementById("t-reset").onclick = function() {
  clearInterval(tid); tid = null; sec = 15 * 60; drawTimer();
  document.getElementById("t-start").textContent = "Start";
};

// 5. Habits
const habitNames = ["Szklanka wody", "Krótki spacer", "Chwila ciszy"];
const saved = JSON.parse(localStorage.getItem("habits-preview") || "{}");
const hBox = document.getElementById("habits");
habitNames.forEach(name => {
  const lbl = document.createElement("label");
  lbl.className = "habit" + (saved[name] ? " done" : "");
  const cb = document.createElement("input");
  cb.type = "checkbox"; cb.checked = !!saved[name];
  cb.onchange = () => {
    saved[name] = cb.checked;
    localStorage.setItem("habits-preview", JSON.stringify(saved));
    lbl.classList.toggle("done", cb.checked);
  };
  const sp = document.createElement("span"); sp.textContent = name;
  lbl.append(cb, sp); hBox.append(lbl);
});

// 6. Quote
const quotes = [
  "Nie musisz robić wszystkiego naraz — wystarczy jeden mały krok.",
  "Twój ogród rośnie w swoim własnym tempie.",
  "Zatrzymaj się na chwilę i zauważ coś pięknego wokół siebie.",
  "Delikatność też jest siłą."
];
function nextQuote() {
  document.getElementById("quote-txt").textContent = quotes[Math.floor(Math.random() * quotes.length)];
}
nextQuote();
document.getElementById("quote-next").onclick = nextQuote;

// 7. Mood
const moodList = ["Spokój", "Radość", "Zaduma", "Zmęczenie"];
let curMood = localStorage.getItem("mood-preview") || "";
const mBox = document.getElementById("moods");
moodList.forEach(m => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "mood-btn" + (curMood === m ? " on" : "");
  b.textContent = m;
  b.onclick = () => {
    curMood = m; localStorage.setItem("mood-preview", m);
    mBox.querySelectorAll(".mood-btn").forEach(x => x.classList.toggle("on", x.textContent === m));
  };
  mBox.append(b);
});

// 8. Countdown to Spring (March 21)
(function() {
  const now = new Date();
  let spring = new Date(now.getFullYear(), 2, 21);
  if (now > spring) spring = new Date(now.getFullYear() + 1, 2, 21);
  document.getElementById("spring-days").textContent = Math.ceil((spring - now) / 86400000);
})();

// 9. 3 things for today
const tBox = document.getElementById("mini-todos");
const tSaved = JSON.parse(localStorage.getItem("todos-preview") || '["","",""]');
for (let i = 0; i < 3; i++) {
  const inp = document.createElement("input");
  inp.className = "todo-in"; inp.placeholder = (i + 1) + ". ..."; inp.value = tSaved[i] || "";
  inp.oninput = () => { tSaved[i] = inp.value; localStorage.setItem("todos-preview", JSON.stringify(tSaved)); };
  tBox.append(inp);
}

// 10. Virtual Plant
let waters = Number(localStorage.getItem("plant-waters") || 0);
const stages = ["🌰", "🌱", "🌿", "🌷", "🌹"];
function drawPlant() {
  const idx = Math.min(stages.length - 1, Math.floor(waters / 2));
  document.getElementById("plant-icon").textContent = stages[idx];
  document.getElementById("plant-info").textContent = "Podlano: " + waters + " razy";
}
drawPlant();
document.getElementById("water-btn").onclick = () => {
  waters++; localStorage.setItem("plant-waters", waters); drawPlant();
};

// 11. Breathing Circle
let bId = null, bStep = 0;
const bCircle = document.getElementById("breath-c");
document.getElementById("breath-btn").onclick = function() {
  if (bId) {
    clearInterval(bId); bId = null; this.textContent = "Start";
    bCircle.classList.remove("inhale"); bCircle.textContent = "Spokój"; return;
  }
  this.textContent = "Stop";
  const run = () => {
    const phase = bStep % 2;
    bCircle.classList.toggle("inhale", phase === 0);
    bCircle.textContent = phase === 0 ? "Wdech..." : "Wydech...";
    bStep++;
  };
  run();
  bId = setInterval(run, 4000);
};

// 12. Gratitude Jar
const jar = JSON.parse(localStorage.getItem("jar-preview") || "[]");
document.getElementById("jar-add").onclick = () => {
  const inp = document.getElementById("jar-in");
  const v = inp.value.trim(); if (!v) return;
  jar.push(v); localStorage.setItem("jar-preview", JSON.stringify(jar));
  inp.value = ""; document.getElementById("jar-out").textContent = "Wrzucono do słoika (" + jar.length + ")";
};
document.getElementById("jar-pick").onclick = () => {
  document.getElementById("jar-out").textContent = jar.length
    ? "„" + jar[Math.floor(Math.random() * jar.length)] + "”"
    : "Słoik jest jeszcze pusty.";
};
