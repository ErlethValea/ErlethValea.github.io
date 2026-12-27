/* Filmy i seriale — dziennik z plakatem, oceną 5 gwiazdek, gatunkiem i przemyśleniami.
   Stan zapisywany w localStorage ("films-v1"). */
const FILM_GENRES = [
  "Akcja", "Animacja", "Biograficzny", "Dokumentalny", "Dramat", "Familijny", "Fantasy",
  "Historyczny", "Horror", "Komedia", "Kryminał", "Musical", "Muzyczny", "Mystery",
  "Przygodowy", "Romans", "Sci-Fi", "Thriller", "Western", "Wojenny"
];
const SERIAL_GENRES = [
  "Akcja", "Animacja", "Biograficzny", "Dokumentalny", "Dramat", "Fantasy", "Horror",
  "Komedia", "Kryminał", "Reality show", "Romans", "Sci-Fi", "Talk-show", "Telenowela", "Thriller"
];
const FILM_MAX_FILE = 1.5e6;

let filmsState = load("films-v1", []);
if (!Array.isArray(filmsState)) filmsState = [];

/* stan formularza dodawania */
let filmType = "film";      // "film" | "serial"
let filmRating = 0;         // 0..5
let filmGenre = "";
let filmPoster = null;      // dataURL plakatu

/* filtry i sortowanie listy */
let filmFilterType = "all"; // all | film | serial
let filmFilterGenre = "";
let filmSort = "new";       // new | best | worst | az

function filmPlural(n, one, few, many) {
  if (n === 1) return "1 " + one;
  const m = n % 10, m100 = n % 100;
  if (m >= 2 && m <= 4 && (m100 < 12 || m100 > 14)) return n + " " + few;
  return n + " " + many;
}

/* przełącznik Film / Serial */
function filmTypeControl(getVal, setVal) {
  const wrap = h("div", { cls: "film-type-toggle", role: "group", "aria-label": "Typ: film czy serial" });
  const bFilm = h("button", { cls: "film-type-btn", type: "button" }, "Film");
  const bSerial = h("button", { cls: "film-type-btn", type: "button" }, "Serial");
  const paint = () => {
    const v = getVal();
    bFilm.classList.toggle("on", v === "film");
    bFilm.setAttribute("aria-pressed", v === "film" ? "true" : "false");
    bSerial.classList.toggle("on", v === "serial");
    bSerial.setAttribute("aria-pressed", v === "serial" ? "true" : "false");
  };
  bFilm.addEventListener("click", () => { setVal("film"); paint(); });
  bSerial.addEventListener("click", () => { setVal("serial"); paint(); });
  paint();
  wrap.append(bFilm, bSerial);
  return wrap;
}

/* select z gatunkami: grupa „Filmy" i grupa „Seriale" */
function filmGenreSelect(value, onChange) {
  const sel = h("select", { cls: "film-select", "aria-label": "Gatunek" });
  sel.append(h("option", { value: "" }, "Gatunek (opcjonalnie)"));
  const gFilm = h("optgroup", { label: "Filmy" });
  FILM_GENRES.forEach(g => gFilm.append(h("option", { value: g }, g)));
  const gSerial = h("optgroup", { label: "Seriale" });
  SERIAL_GENRES.forEach(g => gSerial.append(h("option", { value: g }, g)));
  sel.append(gFilm, gSerial);
  sel.value = value || "";
  sel.addEventListener("change", () => onChange(sel.value));
  return sel;
}

/* 5 klikalnych gwiazdek (tylko pełne gwiazdki); kliknięcie tej samej gwiazdki zdejmuje ocenę */
function filmStarsControl(getVal, setVal) {
  const wrap = h("div", { cls: "film-stars", role: "group", "aria-label": "Ocena w gwiazdkach" });
  const btns = [];
  for (let i = 1; i <= 5; i++) {
    const b = h("button", { cls: "film-star", type: "button", "aria-label": "Oceń na " + i + " z 5", title: i + " / 5" }, "★");
    b.addEventListener("click", () => {
      const v = getVal();
      setVal(v === i ? 0 : i);
      paint();
    });
    btns.push(b);
    wrap.append(b);
  }
  const paint = () => {
    const v = getVal();
    btns.forEach((b, idx) => {
      const on = idx < v;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };
  paint();
  return wrap;
}

/* gwiazdki tylko do wyświetlania */
function filmStarsView(rating) {
  const r = Math.max(0, Math.min(5, Number(rating) || 0));
  const wrap = h("span", {
    cls: "film-stars-view",
    role: "img",
    "aria-label": r ? "Ocena " + r + " z 5" : "Brak oceny",
    title: r ? r + " / 5" : "Brak oceny"
  });
  for (let i = 1; i <= 5; i++) wrap.append(h("span", { cls: i <= r ? "on" : "off", "aria-hidden": "true" }, "★"));
  if (!r) wrap.append(h("span", { cls: "film-no-rating" }, "brak oceny"));
  return wrap;
}

/* wybór plakatu: podgląd + wgranie zdjęcia + usunięcie */
function filmPosterControl(current, inputId, onChange) {
  let val = current || null;
  const preview = h("div", { cls: "film-poster-preview" });
  const file = h("input", { cls: "native-file", type: "file", accept: "image/*", id: inputId, "aria-label": "Plakat filmu lub serialu" });
  const label = h("label", { cls: "file-btn", for: inputId }, "＋ Dodaj plakat");

  const paint = () => {
    preview.textContent = "";
    if (val) {
      preview.append(h("img", { src: val, alt: "Podgląd plakatu" }));
      preview.append(h("button", { cls: "att-remove", type: "button", "aria-label": "Usuń plakat",
        on: { click: () => { val = null; onChange(null); paint(); } } }, "✕"));
    } else {
      preview.append(h("span", { cls: "film-poster-empty" }, "Brak plakatu"));
    }
  };
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > FILM_MAX_FILE) { setStatus('Plakat "' + f.name + '" jest za duży (max 1,5 MB)'); file.value = ""; return; }
    val = await readFile(f);
    onChange(val);
    file.value = "";
    paint();
  });
  paint();

  return h("div", { cls: "film-poster-picker" }, preview, file, label);
}

/* formularz edycji wpisu */
function filmEditForm(f) {
  let eType = f.type || "film";
  let eRating = f.rating || 0;
  let eGenre = f.genre || "";
  let ePoster = f.poster || null;

  const titleIn = h("input", { cls: "line", type: "text", placeholder: "Tytuł filmu / serialu", "aria-label": "Tytuł filmu lub serialu" });
  titleIn.value = f.title || "";
  const thoughtsIn = h("textarea", { placeholder: "Twoje przemyślenia o filmie/serialu...", "aria-label": "Przemyślenia" });
  thoughtsIn.value = f.thoughts || "";

  const saveBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
    const t = titleIn.value.trim();
    if (!t) { setStatus("Podaj tytuł filmu lub serialu"); return; }
    const prev = { title: f.title, type: f.type, genre: f.genre, rating: f.rating, thoughts: f.thoughts, poster: f.poster };
    f.title = t;
    f.type = eType;
    f.genre = eGenre;
    f.rating = eRating;
    f.thoughts = thoughtsIn.value.trim();
    f.poster = ePoster;
    if (!store("films-v1", filmsState)) {
      Object.assign(f, prev);
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z plakatami");
      return;
    }
    editingId = null;
    render();
    setStatus("Zapisano zmiany ✓");
  } } }, "Zapisz");
  const cancelBtn = h("button", { cls: "pill", type: "button", on: { click: () => { editingId = null; render(); } } }, "Anuluj");

  return h("article", { cls: "card editing film-edit" },
    h("div", { cls: "post-head" },
      h("span", { cls: "post-author" }, "Filmy i seriale"),
      h("span", { cls: "meta" }, fmtDate(f.ts))
    ),
    h("div", { cls: "film-form" },
      filmPosterControl(ePoster, "film-poster-edit", v => { ePoster = v; }),
      h("div", { cls: "film-form-fields" },
        titleIn,
        h("div", { cls: "film-line" },
          h("span", { cls: "film-label" }, "Typ"),
          filmTypeControl(() => eType, v => { eType = v; }),
          h("span", { cls: "film-label" }, "Gatunek"),
          filmGenreSelect(eGenre, v => { eGenre = v; })
        ),
        h("div", { cls: "film-line" },
          h("span", { cls: "film-label" }, "Ocena"),
          filmStarsControl(() => eRating, v => { eRating = v; })
        ),
        thoughtsIn,
        h("div", { cls: "row" }, cancelBtn, saveBtn)
      )
    )
  );
}

function renderFilms(m) {
  /* --- dodawanie wpisu --- */
  const titleIn = h("input", { cls: "line", type: "text", placeholder: "Tytuł filmu / serialu", "aria-label": "Tytuł filmu lub serialu" });
  const thoughtsIn = h("textarea", { placeholder: "Twoje przemyślenia o filmie/serialu...", "aria-label": "Przemyślenia" });

  const saveBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
    const title = titleIn.value.trim();
    if (!title) { setStatus("Podaj tytuł filmu lub serialu"); return; }
    const id = String(Date.now());
    filmsState.push({
      id, ts: Date.now(), title,
      type: filmType, genre: filmGenre, rating: filmRating,
      thoughts: thoughtsIn.value.trim(), poster: filmPoster
    });
    justAddedId = id;
    if (!store("films-v1", filmsState)) {
      filmsState.pop();
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z plakatami");
      return;
    }
    filmType = "film"; filmRating = 0; filmGenre = ""; filmPoster = null;
    render(); setStatus("Dodano do listy ✓");
  } } }, "Dodaj");

  m.append(h("section", { cls: "box film-add" },
    h("div", { cls: "film-form" },
      filmPosterControl(filmPoster, "film-poster", v => { filmPoster = v; }),
      h("div", { cls: "film-form-fields" },
        titleIn,
        h("div", { cls: "film-line" },
          h("span", { cls: "film-label" }, "Typ"),
          filmTypeControl(() => filmType, v => { filmType = v; }),
          h("span", { cls: "film-label" }, "Gatunek"),
          filmGenreSelect(filmGenre, v => { filmGenre = v; })
        ),
        h("div", { cls: "film-line" },
          h("span", { cls: "film-label" }, "Ocena"),
          filmStarsControl(() => filmRating, v => { filmRating = v; })
        ),
        thoughtsIn,
        h("div", { cls: "row" }, saveBtn)
      )
    )
  ));

  if (!filmsState.length) {
    m.append(h("p", { cls: "empty" }, "Jeszcze żadnych filmów ani seriali. Dodaj pierwszy!"));
    return;
  }

  /* --- licznik i średnia ocen --- */
  const filmCount = filmsState.filter(f => (f.type || "film") === "film").length;
  const serialCount = filmsState.filter(f => f.type === "serial").length;
  const rated = filmsState.filter(f => f.rating > 0);
  const avg = rated.length ? rated.reduce((s, f) => s + f.rating, 0) / rated.length : 0;
  const avgText = avg ? avg.toFixed(1).replace(".", ",") : "–";

  const stats = h("div", { cls: "film-stats" },
    h("span", {}, h("strong", {}, filmPlural(filmCount, "film", "filmy", "filmów"))),
    h("span", {}, h("strong", {}, filmPlural(serialCount, "serial", "seriale", "seriali"))),
    h("span", {}, "Średnia ocen: ", h("strong", {}, avgText + " ★"),
      rated.length ? " (z " + rated.length + " ocenionych)" : " (brak ocen)")
  );

  /* --- filtry i sortowanie --- */
  const typeFilters = [["all", "Wszystkie"], ["film", "Filmy"], ["serial", "Seriale"]];
  const filterRow = h("div", { cls: "film-filters" });
  typeFilters.forEach(([v, label]) => {
    filterRow.append(h("button", {
      cls: "film-filter-btn" + (filmFilterType === v ? " on" : ""),
      type: "button",
      "aria-pressed": filmFilterType === v ? "true" : "false",
      on: { click: () => { filmFilterType = v; render(); } }
    }, label));
  });

  const genres = [...new Set(filmsState.map(f => f.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pl"));
  const genreSel = h("select", { cls: "film-select", "aria-label": "Filtruj po gatunku" });
  genreSel.append(h("option", { value: "" }, "Wszystkie gatunki"));
  genres.forEach(g => genreSel.append(h("option", { value: g }, g)));
  if (filmFilterGenre && !genres.includes(filmFilterGenre)) filmFilterGenre = "";
  genreSel.value = filmFilterGenre;
  genreSel.addEventListener("change", () => { filmFilterGenre = genreSel.value; render(); });

  const sortSel = h("select", { cls: "film-select", "aria-label": "Sortuj" });
  [["new", "Najnowsze"], ["best", "Najlepiej oceniane"], ["worst", "Najniżej oceniane"], ["az", "Tytuł A–Z"]]
    .forEach(([v, l]) => sortSel.append(h("option", { value: v }, l)));
  sortSel.value = filmSort;
  sortSel.addEventListener("change", () => { filmSort = sortSel.value; render(); });

  filterRow.append(genreSel, sortSel);

  m.append(h("section", { cls: "box film-toolbar" }, stats, filterRow));

  /* --- lista wpisów --- */
  const visible = filmsState.filter(f =>
    (filmFilterType === "all" || (f.type || "film") === filmFilterType) &&
    (!filmFilterGenre || f.genre === filmFilterGenre)
  ).slice();

  if (filmSort === "best") visible.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.ts - a.ts);
  else if (filmSort === "worst") visible.sort((a, b) => (a.rating || 0) - (b.rating || 0) || b.ts - a.ts);
  else if (filmSort === "az") visible.sort((a, b) => a.title.localeCompare(b.title, "pl"));
  else visible.sort((a, b) => b.ts - a.ts);

  if (!visible.length) {
    m.append(h("p", { cls: "empty" }, "Brak wpisów dla wybranych filtrów."));
    return;
  }

  const grid = h("section", { cls: "film-grid" });
  visible.forEach(f => {
    if (editingId === f.id) { grid.append(filmEditForm(f)); return; }

    const addCls = isNew(f.id) ? " new" : "";
    if (isNew(f.id)) justAddedId = null;

    const card = h("article", { cls: "film-card" + addCls, "data-id": f.id });
    const poster = h("div", { cls: "film-card-poster" });
    if (f.poster) poster.append(h("img", { src: f.poster, alt: "Plakat: " + f.title, loading: "lazy" }));
    else poster.append(h("span", { cls: "film-card-noimg", "aria-hidden": "true" }, f.type === "serial" ? "📺" : "🎬"));
    card.append(poster);

    const body = h("div", { cls: "film-card-body" },
      h("h3", { cls: "film-card-title" }, f.title),
      h("div", { cls: "film-card-meta" },
        h("span", { cls: "film-badge " + (f.type === "serial" ? "serial" : "film") }, f.type === "serial" ? "Serial" : "Film"),
        f.genre ? h("span", { cls: "film-genre" }, f.genre) : null
      ),
      filmStarsView(f.rating),
      f.thoughts ? h("p", { cls: "film-thoughts" }, f.thoughts) : null,
      h("div", { cls: "card-actions" },
        h("button", { cls: "pill", type: "button", on: { click: () => { editingId = f.id; render(); } } }, "Edytuj"),
        confirmBtn("Usuń", () => {
          filmsState = filmsState.filter(x => x.id !== f.id);
          store("films-v1", filmsState);
          render();
        })
      )
    );
    card.append(body);
    grid.append(card);
  });

  m.append(grid);
}
