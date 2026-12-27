/* przepis: linie "składnik — wartość" z kropkowanym łącznikiem */
function recipeBodyLines(text) {
  const wrap = h("div", { cls: "recipe-body" });
  const lines = String(text || "").split("\n").map(l => l.trim()).filter(Boolean);
  lines.forEach(line => {
    const m = line.match(/^(.+?)\s*(?:[—–:=|]\s*|\s*-\s+|\s{2,})(.+)$/);
    if (m && m[1].length <= 34 && m[2].length <= 30) {
      wrap.append(h("div", { cls: "recipe-line" },
        h("span", { cls: "rl-name" }, m[1].trim()),
        h("span", { cls: "rl-dots" }),
        h("span", { cls: "rl-val" }, m[2].trim())
      ));
    } else {
      wrap.append(h("p", {}, line));
    }
  });
  return wrap;
}
function renderRecipes(m) {
  m.append(h("div", { cls: "mhead" }, h("h2", {}, "Przepisy"), h("p", { cls: "sub" }, "To, co gotuję i zapisuję dla siebie"), h("span", { cls: "sep" })));

  const name = h("input", { cls: "line", type: "text", placeholder: "Nazwa przepisu", "aria-label": "Nazwa przepisu" });
  const tags = h("input", { cls: "line", type: "text", placeholder: "Kategorie (np. śniadanie, jesień)", "aria-label": "Kategorie przepisu" });
  const body = h("textarea", { placeholder: "Składniki i kroki — po jednej linii...", "aria-label": "Treść przepisu" });
  m.append(
    h("section", { cls: "box" }, name, tags, body,
      h("div", { cls: "row" }, h("button", { cls: "pill", type: "button", on: { click: () => {
        const n = name.value.trim(), t = body.value.trim();
        if (!n || !t) { setStatus("Podaj nazwę i treść przepisu"); return; }
        const id = String(Date.now());
        recipeItems.push({ id, ts: Date.now(), name: n, tags: tags.value.trim(), body: t });
        justAddedId = id;
        if (!store("recipes-v1", recipeItems)) setStatus("Nie udało się zapisać przepisu w tej przeglądarce");
        render(); setStatus("Dodano przepis ✓");
      } } }, "Zapisz")))
  );

  if (!recipeItems.length) {
    m.append(h("p", { cls: "empty" }, "Jeszcze żadnego przepisu. Dodaj ten pierwszy."));
    return;
  }
  const list = h("section");
  const sortedR = recipeItems.slice().sort((a, b) => b.ts - a.ts);
  sortedR.forEach((r, idx) => {
    if (idx > 0) list.append(sep());
    if (editingId === r.id) {
      const en = h("input", { cls: "line", type: "text", placeholder: "Nazwa przepisu", "aria-label": "Nazwa przepisu" });
      en.value = r.name;
      const eg = h("input", { cls: "line", type: "text", placeholder: "Kategorie", "aria-label": "Kategorie przepisu" });
      eg.value = r.tags || "";
      const eb = h("textarea", { placeholder: "Składniki i kroki...", "aria-label": "Treść przepisu" });
      eb.value = r.body;
      list.append(h("article", { cls: "card editing" },
        h("div", { cls: "post-head" },
          h("span", { cls: "post-author" }, "Przepisy"),
          h("span", { cls: "meta" }, fmtDate(r.ts))
        ),
        en, eg, eb,
        h("div", { cls: "row" },
          h("button", { cls: "pill", type: "button", on: { click: () => { editingId = null; render(); } } }, "Anuluj"),
          h("button", { cls: "pill", type: "button", on: { click: () => {
            const n = en.value.trim(), b = eb.value.trim();
            if (!n || !b) { setStatus("Podaj nazwę i treść przepisu"); return; }
            r.name = n; r.tags = eg.value.trim(); r.body = b;
            store("recipes-v1", recipeItems); editingId = null; render(); setStatus("Zapisano zmiany ✓");
          } } }, "Zapisz")
        )
      ));
      return;
    }
    const addCls = isNew(r.id) ? " new" : "";
    if (isNew(r.id)) justAddedId = null;
    list.append(h("article", { cls: "card" + addCls, "data-id": r.id },
      h("h3", {}, r.name),
      h("div", { cls: "post-head" },
        r.tags ? h("span", { cls: "post-author" }, r.tags) : null,
        h("span", { cls: "meta" }, fmtDate(r.ts))
      ),
      recipeBodyLines(r.body),
      h("div", { cls: "card-actions" },
        h("button", { cls: "pill", type: "button", on: { click: () => { editingId = r.id; render(); } } }, "Edytuj"),
        confirmBtn("Usuń", () => {
          recipeItems = recipeItems.filter(x => x.id !== r.id); store("recipes-v1", recipeItems); render();
        })
      )
    ));
  });
  m.append(list);
}
