/* Biblioteka — dziennik książek: okładka, tytuł, autor, gatunek, ocena 5 gwiazdek, przemyślenia.
   Stan zapisywany w localStorage ("books-v1"). */
const BOOK_GENRES = [
  "Biografia", "Dla dzieci", "Dla młodzieży", "Dramat", "Esej", "Fantastyka", "Fantasy",
  "Historyczna", "Horror", "Klasyka", "Komiks", "Kryminał", "Kucharska", "Literatura faktu",
  "Literatura piękna", "Naukowa", "Podróżnicza", "Poezja", "Poradnik", "Przygodowa",
  "Reportaż", "Romans", "Sci-Fi", "Thriller"
];
const BOOK_MAX_FILE = 1.5e6;

let booksState = load("books-v1", []);
if (!Array.isArray(booksState)) booksState = [];

/* stan formularza dodawania */
let bookRating = 0;     // 0..5
let bookGenre = "";
let bookCover = null;   // dataURL okładki

/* filtry i sortowanie listy */
let bookFilterGenre = "";
let bookSort = "new";   // new | best | worst | title | author

function bookPlural(n, one, few, many) {
  if (n === 1) return "1 " + one;
  const m = n % 10, m100 = n % 100;
  if (m >= 2 && m <= 4 && (m100 < 12 || m100 > 14)) return n + " " + few;
  return n + " " + many;
}

/* select z gatunkami książek */
function bookGenreSelect(value, onChange) {
  const sel = h("select", { cls: "book-select", "aria-label": "Gatunek" });
  sel.append(h("option", { value: "" }, "Gatunek (opcjonalnie)"));
  BOOK_GENRES.forEach(g => sel.append(h("option", { value: g }, g)));
  sel.value = value || "";
  sel.addEventListener("change", () => onChange(sel.value));
  return sel;
}

/* 5 klikalnych gwiazdek (tylko pełne); kliknięcie tej samej zdejmuje ocenę */
function bookStarsControl(getVal, setVal) {
  const wrap = h("div", { cls: "book-stars", role: "group", "aria-label": "Ocena w gwiazdkach" });
  const btns = [];
  for (let i = 1; i <= 5; i++) {
    const b = h("button", { cls: "book-star", type: "button", "aria-label": "Oceń na " + i + " z 5", title: i + " / 5" }, "★");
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
function bookStarsView(rating) {
  const r = Math.max(0, Math.min(5, Number(rating) || 0));
  const wrap = h("span", {
    cls: "book-stars-view",
    role: "img",
    "aria-label": r ? "Ocena " + r + " z 5" : "Brak oceny",
    title: r ? r + " / 5" : "Brak oceny"
  });
  for (let i = 1; i <= 5; i++) wrap.append(h("span", { cls: i <= r ? "on" : "off", "aria-hidden": "true" }, "★"));
  if (!r) wrap.append(h("span", { cls: "book-no-rating" }, "brak oceny"));
  return wrap;
}

/* wybór okładki: podgląd + wgranie zdjęcia + usunięcie */
function bookCoverControl(current, inputId, onChange) {
  let val = current || null;
  const preview = h("div", { cls: "book-cover-preview" });
  const file = h("input", { cls: "native-file", type: "file", accept: "image/*", id: inputId, "aria-label": "Okładka książki" });
  const label = h("label", { cls: "file-btn", for: inputId }, "＋ Dodaj okładkę");

  const paint = () => {
    preview.textContent = "";
    if (val) {
      preview.append(h("img", { src: val, alt: "Podgląd okładki" }));
      preview.append(h("button", { cls: "att-remove", type: "button", "aria-label": "Usuń okładkę",
        on: { click: () => { val = null; onChange(null); paint(); } } }, "✕"));
    } else {
      preview.append(h("span", { cls: "book-cover-empty" }, "Brak okładki"));
    }
  };
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > BOOK_MAX_FILE) { setStatus('Okładka "' + f.name + '" jest za duża (max 1,5 MB)'); file.value = ""; return; }
    val = await readFile(f);
    onChange(val);
    file.value = "";
    paint();
  });
  paint();

  return h("div", { cls: "book-cover-picker" }, preview, file, label);
}

/* formularz edycji wpisu */
function bookEditForm(b) {
  let eRating = b.rating || 0;
  let eGenre = b.genre || "";
  let eCover = b.cover || null;

  const titleIn = h("input", { cls: "line", type: "text", placeholder: "Tytuł książki", "aria-label": "Tytuł książki" });
  titleIn.value = b.title || "";
  const authorIn = h("input", { cls: "book-author-in", type: "text", placeholder: "Autor", "aria-label": "Autor" });
  authorIn.value = b.author || "";
  const thoughtsIn = h("textarea", { placeholder: "Twoje przemyślenia o książce...", "aria-label": "Przemyślenia" });
  thoughtsIn.value = b.thoughts || "";

  const saveBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
    const t = titleIn.value.trim();
    if (!t) { setStatus("Podaj tytuł książki"); return; }
    const prev = { title: b.title, author: b.author, genre: b.genre, rating: b.rating, thoughts: b.thoughts, cover: b.cover };
    b.title = t;
    b.author = authorIn.value.trim();
    b.genre = eGenre;
    b.rating = eRating;
    b.thoughts = thoughtsIn.value.trim();
    b.cover = eCover;
    if (!store("books-v1", booksState)) {
      Object.assign(b, prev);
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z okładkami");
      return;
    }
    editingId = null;
    render();
    setStatus("Zapisano zmiany ✓");
  } } }, "Zapisz");
  const cancelBtn = h("button", { cls: "pill", type: "button", on: { click: () => { editingId = null; render(); } } }, "Anuluj");

  return h("article", { cls: "card editing book-edit" },
    h("div", { cls: "post-head" },
      h("span", { cls: "post-author" }, "Biblioteka"),
      h("span", { cls: "meta" }, fmtDate(b.ts))
    ),
    h("div", { cls: "book-form" },
      bookCoverControl(eCover, "book-cover-edit", v => { eCover = v; }),
      h("div", { cls: "book-form-fields" },
        titleIn,
        authorIn,
        h("div", { cls: "book-line" },
          h("span", { cls: "book-label" }, "Gatunek"),
          bookGenreSelect(eGenre, v => { eGenre = v; })
        ),
        h("div", { cls: "book-line" },
          h("span", { cls: "book-label" }, "Ocena"),
          bookStarsControl(() => eRating, v => { eRating = v; })
        ),
        thoughtsIn,
        h("div", { cls: "row" }, cancelBtn, saveBtn)
      )
    )
  );
}

function renderBooks(m) {
  /* --- dodawanie wpisu --- */
  const titleIn = h("input", { cls: "line", type: "text", placeholder: "Tytuł książki", "aria-label": "Tytuł książki" });
  const authorIn = h("input", { cls: "book-author-in", type: "text", placeholder: "Autor", "aria-label": "Autor" });
  const thoughtsIn = h("textarea", { placeholder: "Twoje przemyślenia o książce...", "aria-label": "Przemyślenia" });

  const saveBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
    const title = titleIn.value.trim();
    if (!title) { setStatus("Podaj tytuł książki"); return; }
    const id = String(Date.now());
    booksState.push({
      id, ts: Date.now(), title,
      author: authorIn.value.trim(), genre: bookGenre, rating: bookRating,
      thoughts: thoughtsIn.value.trim(), cover: bookCover
    });
    justAddedId = id;
    if (!store("books-v1", booksState)) {
      booksState.pop();
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z okładkami");
      return;
    }
    bookRating = 0; bookGenre = ""; bookCover = null;
    render(); setStatus("Dodano do biblioteki ✓");
  } } }, "Dodaj");

  m.append(h("section", { cls: "box book-add" },
    h("div", { cls: "book-form" },
      bookCoverControl(bookCover, "book-cover", v => { bookCover = v; }),
      h("div", { cls: "book-form-fields" },
        titleIn,
        authorIn,
        h("div", { cls: "book-line" },
          h("span", { cls: "book-label" }, "Gatunek"),
          bookGenreSelect(bookGenre, v => { bookGenre = v; })
        ),
        h("div", { cls: "book-line" },
          h("span", { cls: "book-label" }, "Ocena"),
          bookStarsControl(() => bookRating, v => { bookRating = v; })
        ),
        thoughtsIn,
        h("div", { cls: "row" }, saveBtn)
      )
    )
  ));

  if (!booksState.length) {
    m.append(h("p", { cls: "empty" }, "Jeszcze żadnych książek. Dodaj pierwszą!"));
    return;
  }

  /* --- licznik i średnia ocen --- */
  const rated = booksState.filter(b => b.rating > 0);
  const avg = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0;
  const avgText = avg ? avg.toFixed(1).replace(".", ",") : "–";

  const stats = h("div", { cls: "book-stats" },
    h("span", {}, h("strong", {}, bookPlural(booksState.length, "książka", "książki", "książek"))),
    h("span", {}, "Średnia ocen: ", h("strong", {}, avgText + " ★"),
      rated.length ? " (z " + rated.length + " ocenionych)" : " (brak ocen)")
  );

  /* --- filtry i sortowanie --- */
  const genres = [...new Set(booksState.map(b => b.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pl"));
  const genreSel = h("select", { cls: "book-select", "aria-label": "Filtruj po gatunku" });
  genreSel.append(h("option", { value: "" }, "Wszystkie gatunki"));
  genres.forEach(g => genreSel.append(h("option", { value: g }, g)));
  if (bookFilterGenre && !genres.includes(bookFilterGenre)) bookFilterGenre = "";
  genreSel.value = bookFilterGenre;
  genreSel.addEventListener("change", () => { bookFilterGenre = genreSel.value; render(); });

  const sortSel = h("select", { cls: "book-select", "aria-label": "Sortuj" });
  [["new", "Najnowsze"], ["best", "Najlepiej oceniane"], ["worst", "Najniżej oceniane"], ["title", "Tytuł A–Z"], ["author", "Autor A–Z"]]
    .forEach(([v, l]) => sortSel.append(h("option", { value: v }, l)));
  sortSel.value = bookSort;
  sortSel.addEventListener("change", () => { bookSort = sortSel.value; render(); });

  const filterRow = h("div", { cls: "book-filters" }, genreSel, sortSel);
  m.append(h("section", { cls: "box book-toolbar" }, stats, filterRow));

  /* --- lista wpisów --- */
  const visible = booksState.filter(b => !bookFilterGenre || b.genre === bookFilterGenre).slice();

  if (bookSort === "best") visible.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.ts - a.ts);
  else if (bookSort === "worst") visible.sort((a, b) => (a.rating || 0) - (b.rating || 0) || b.ts - a.ts);
  else if (bookSort === "title") visible.sort((a, b) => a.title.localeCompare(b.title, "pl"));
  else if (bookSort === "author") visible.sort((a, b) => (a.author || "").localeCompare(b.author || "", "pl"));
  else visible.sort((a, b) => b.ts - a.ts);

  if (!visible.length) {
    m.append(h("p", { cls: "empty" }, "Brak książek dla wybranego gatunku."));
    return;
  }

  const grid = h("section", { cls: "book-grid" });
  visible.forEach(b => {
    if (editingId === b.id) { grid.append(bookEditForm(b)); return; }

    const addCls = isNew(b.id) ? " new" : "";
    if (isNew(b.id)) justAddedId = null;

    const card = h("article", { cls: "book-card" + addCls, "data-id": b.id });
    const cover = h("div", { cls: "book-card-cover" });
    if (b.cover) cover.append(h("img", { src: b.cover, alt: "Okładka: " + b.title, loading: "lazy" }));
    else cover.append(h("span", { cls: "book-card-nocover", "aria-hidden": "true" }, "📖"));
    card.append(cover);

    const body = h("div", { cls: "book-card-body" },
      h("h3", { cls: "book-card-title" }, b.title),
      h("div", { cls: "book-card-meta" },
        b.author ? h("span", { cls: "book-author" }, b.author) : null,
        b.genre ? h("span", { cls: "book-badge" }, b.genre) : null
      ),
      bookStarsView(b.rating),
      b.thoughts ? h("p", { cls: "book-thoughts" }, b.thoughts) : null,
      h("div", { cls: "card-actions" },
        h("button", { cls: "pill", type: "button", on: { click: () => { editingId = b.id; render(); } } }, "Edytuj"),
        confirmBtn("Usuń", () => {
          booksState = booksState.filter(x => x.id !== b.id);
          store("books-v1", booksState);
          render();
        })
      )
    );
    card.append(body);
    grid.append(card);
  });

  m.append(grid);
}
