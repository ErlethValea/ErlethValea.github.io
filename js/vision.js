function renderVision(m) {
  m.append(h("div", { cls: "mhead" }, h("h2", {}, "Vision 2027"), h("p", { cls: "sub" }, "Twoje tablice i notatki"), h("span", { cls: "sep" })));

  const file = h("input", { cls: "native-file", type: "file", accept: "image/*", multiple: "", id: "vision-file", "aria-label": "Zdjęcia do tablicy wizji" });
  const fileBtn = h("label", { cls: "file-btn", for: "vision-file" }, "＋ Dodaj zdjęcia");
  const fileName = h("span", { cls: "file-name" }, "Nie wybrano plików");
  file.addEventListener("change", () => {
    const n = file.files.length;
    fileName.textContent = n ? (n === 1 ? file.files[0].name : n + " zdjęć") : "Nie wybrano plików";
  });
  const text = h("textarea", { placeholder: "Dopisz, co chcesz, co czujesz, co to dla Ciebie znaczy...", "aria-label": "Notatka do tablicy wizji" });
  const add = h("button", { cls: "pill", type: "button", on: { click: async () => {
    const t = text.value.trim();
    const files = [...file.files];
    if (!t && !files.length) return;
    const images = [];
    for (const f of files) {
      if (f.size > 1.5e6) { setStatus("Jedno ze zdjęć jest za duże, wybierz mniejsze"); continue; }
      images.push(await readFile(f));
    }
    const id = String(Date.now());
    const item = { id, ts: Date.now(), text: t, images };
    visionItems.push(item);
    if (!store("vision-v2", visionItems)) {
      visionItems.pop();
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z plikami");
      return;
    }
    justAddedId = id;
    render(); setStatus("Dodano do tablicy ✓");
  } } }, "Dodaj");
  m.append(h("section", { cls: "box" }, text, h("div", { cls: "row" }, h("div", { cls: "file-wrap" }, file, fileBtn, fileName), add)));

  if (!visionItems.length) {
    m.append(h("p", { cls: "empty" }, "Dodaj pierwszy plik albo myśl, np. zdjęcie, kolor, cytat."));
    return;
  }
  const board = h("section", { cls: "board" });
  visionItems.slice().sort((a, b) => b.ts - a.ts).forEach(it => {
    if (editingId === it.id) {
      const eb = h("textarea", { placeholder: "Dopisz, co chcesz, co czujesz...", "aria-label": "Notatka do tablicy wizji" });
      eb.value = it.text || "";
      const card = h("article", { cls: "card editing" },
        h("div", { cls: "post-head" },
          h("span", { cls: "post-author" }, "Vision 2027"),
          h("span", { cls: "meta" }, fmtDate(it.ts))
        )
      );
      card.append(eb);
      card.append(h("div", { cls: "row" },
        h("button", { cls: "pill", type: "button", on: { click: () => { editingId = null; render(); } } }, "Anuluj"),
        h("button", { cls: "pill", type: "button", on: { click: () => {
          it.text = eb.value.trim();
          store("vision-v2", visionItems); editingId = null; render(); setStatus("Zapisano zmiany ✓");
        } } }, "Zapisz")
      ));
      board.append(card);
      return;
    }
    const addCls = isNew(it.id) ? " new" : "";
    if (isNew(it.id)) justAddedId = null;
    const card = h("article", { cls: "card" + addCls, "data-id": it.id },
      h("div", { cls: "post-head" },
        h("span", { cls: "post-author" }, "Vision 2027"),
        h("span", { cls: "meta" }, fmtDate(it.ts))
      )
    );
    if (it.images && it.images.length) {
      const grid = h("div", { cls: "grid" });
      it.images.forEach(src => grid.append(h("div", { cls: "thumb" }, h("img", { src, alt: "", loading: "lazy" }))));
      card.append(grid);
    }
    if (it.text) card.append(h("p", {}, it.text));
    card.append(h("div", { cls: "card-actions" },
      h("button", { cls: "pill", type: "button", on: { click: () => { editingId = it.id; render(); } } }, "Edytuj"),
      confirmBtn("Usuń", () => {
        visionItems = visionItems.filter(x => x.id !== it.id); store("vision-v2", visionItems); render();
      })
    ));
    board.append(card);
  });
  m.append(board);
}
