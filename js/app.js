/* kategorie z lewej kolumny — przyciski przekierowują do widoku kategorii;
   "home" to ten sam widok co "garden" (zakładka Home w górnym menu) */
const CATEGORIES = {
  plan: { label: "Plan", sub: "Plany i cele na najbliższy czas" },
  nawyki: { label: "Nawyki", sub: "Małe kroki robione regularnie" },
  biblioteka: { label: "biblioteka", sub: "Książki i rzeczy do przeczytania" },
  "filmy-i-serialne": { label: "filmy i seriale", sub: "Filmy i seriale, które chcesz obejrzeć" }
};

function renderCategory(m, key) {
  const cat = CATEGORIES[key];
  if (!cat) { m.append(h("p", { cls: "empty" }, "Nie znaleziono takiej kategorii.")); return; }
  m.append(h("div", { cls: "mhead" },
    h("h2", {}, cat.label),
    h("p", { cls: "sub" }, cat.sub),
    h("span", { cls: "sep" })
  ));
  if (key === "nawyki") { renderHabits(m); return; }
  if (key === "filmy-i-serialne") { renderFilms(m); return; }
  if (key === "biblioteka") { renderBooks(m); return; }
  m.append(h("p", { cls: "empty" }, "Jeszcze pusto w tej kategorii."));
}

let lastRenderedView = null;

function render() {
  const viewChanged = lastRenderedView !== view;
  lastRenderedView = view;
  document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("on", view === b.dataset.view));
  document.querySelectorAll("[data-cat]").forEach(b => {
    const target = b.dataset.cat === "home" ? "garden" : "cat:" + b.dataset.cat;
    b.classList.toggle("on", view === target);
  });
  const m = $("#view"); m.textContent = "";
  m.append(h("p", { id: "status", cls: "status" }));
  if (view === "garden") renderGarden(m);
  else if (view === "vision") renderVision(m);
  else if (view === "recipes") renderRecipes(m);
  else if (view.startsWith("cat:")) renderCategory(m, view.slice(4));
  else renderGarden(m);
  const counts = [];
  if (garden.length) counts.push(gardenCountText(garden.length));
  if (visionItems.length) counts.push(visionItems.length + (visionItems.length === 1 ? " zdjęcie na tablicy wizji" : " zdjęć na tablicy wizji"));
  if (recipeItems.length) counts.push(recipeItems.length + (recipeItems.length === 1 ? " przepis" : " przepisów"));
  m.append(h("footer", {}, (counts.join(" · ") || "Jeszcze pusto") + " · Wszystko zostaje w Twojej przeglądarce"));
  /* animacja wejścia tylko przy zmianie widoku/kategorii (nie przy każdym odświeżeniu listy) */
  if (viewChanged) {
    m.classList.remove("view-enter");
    void m.offsetWidth;
    m.classList.add("view-enter");
  }
}

/* adres widoku w pasku adresu: #garden (Home), #vision, #recipes albo #cat-plan, #cat-nawyki, ... */
function viewFromHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash === "garden" || hash === "vision" || hash === "recipes") return hash;
  if (hash === "cat-home") return "garden";
  if (hash.startsWith("cat-")) {
    const key = hash.slice(4);
    if (CATEGORIES[key]) return "cat:" + key;
  }
  return "garden";
}

function goTo(hash, nextView) {
  if (location.hash === "#" + hash) {
    view = nextView; editingId = null; render();
  } else {
    location.hash = hash;
  }
}

document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => {
  goTo(b.dataset.view, b.dataset.view);
}));
document.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.cat === "home") { goTo("garden", "garden"); return; }
  goTo("cat-" + b.dataset.cat, "cat:" + b.dataset.cat);
}));

/* zwijane menu kategorii na telefonie */
const catsToggle = $("#cats-toggle");
const colCats = $("#col-cats");
if (catsToggle && colCats) {
  const catsIcon = catsToggle.querySelector(".cats-toggle-icon");
  const setCatsOpen = (open) => {
    colCats.classList.toggle("open", open);
    catsToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (catsIcon) catsIcon.textContent = open ? "✕" : "☰";
  };
  catsToggle.addEventListener("click", () => setCatsOpen(!colCats.classList.contains("open")));
  colCats.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => {
    if (window.matchMedia("(max-width: 720px)").matches) setCatsOpen(false);
  }));
}
window.addEventListener("hashchange", () => {
  view = viewFromHash(); editingId = null; render();
});

view = viewFromHash();
render();
