/* Wpisy (Home / ogród): tytuł, treść, załączniki (zdjęcia + pliki). Stan w localStorage ("garden-v1"). */
const GARDEN_MAX_FILE = 1.5e6;

function gardenIsImage(att) {
  return ((att.type || "").startsWith("image/")) || /^data:image\//.test(att.data || "");
}

async function gardenPickFiles(files) {
  const out = [];
  for (const f of files) {
    if (f.size > GARDEN_MAX_FILE) { setStatus('Plik "' + f.name + '" jest za duży (max 1,5 MB)'); continue; }
    out.push({ name: f.name, type: f.type || "", data: await readFile(f) });
  }
  return out;
}

function gardenAttachmentNode(att, onRemove) {
  const isImg = gardenIsImage(att);
  const node = h("div", { cls: "garden-att" + (isImg ? " thumb" : " file-chip-wrap") });
  if (isImg) {
    node.append(h("img", { src: att.data, alt: att.name || "Zdjęcie do wpisu", loading: "lazy" }));
  } else {
    node.append(h("a", { cls: "file-chip", href: att.data, download: att.name || "plik", title: att.name || "plik" }, "📎 " + (att.name || "plik")));
  }
  if (onRemove) {
    node.append(h("button", { cls: "att-remove", type: "button", "aria-label": "Usuń załącznik " + (att.name || ""), on: { click: onRemove } }, "✕"));
  }
  return node;
}

function gardenFilesRow(attachments, onRemove) {
  const wrap = h("div", { cls: "garden-files" });
  attachments.forEach(att => wrap.append(gardenAttachmentNode(att, onRemove)));
  return wrap;
}

/* ukryty input pliku + przycisk-label + nazwa wybranych plików (wspólny dla nowego wpisu i edycji) */
function gardenFilePicker(inputId, label, onFiles) {
  const file = h("input", { cls: "native-file", type: "file", multiple: "", id: inputId, "aria-label": "Zdjęcia lub pliki do wpisu" });
  const fileBtn = h("label", { cls: "file-btn", for: inputId }, label);
  const fileName = h("span", { cls: "file-name" }, "Nie wybrano plików");
  file.addEventListener("change", () => {
    const n = file.files.length;
    fileName.textContent = n ? (n === 1 ? file.files[0].name : n + " plików") : "Nie wybrano plików";
    onFiles([...file.files]);
  });
  return { file, wrap: h("div", { cls: "file-wrap" }, file, fileBtn, fileName) };
}

function renderGarden(m) {
  renderBingo(m);
  const title = h("input", { cls: "line", type: "text", placeholder: "Tytuł (opcjonalnie)", "aria-label": "Tytuł wpisu" });
  const body = h("textarea", { placeholder: "Pisz, co chcesz...", "aria-label": "Treść wpisu" });

  const picker = gardenFilePicker("garden-file", "＋ Dodaj zdjęcie / plik", () => {});

  const saveBtn = h("button", { cls: "pill", type: "button", on: { click: async () => {
    const text = body.value.trim();
    const picked = [...picker.file.files];
    if (!text && !picked.length) { setStatus("Napisz coś albo dodaj zdjęcie/plik"); return; }
    const attachments = await gardenPickFiles(picked);
    const id = String(Date.now());
    const entry = { id, ts: Date.now(), title: title.value.trim(), body: text, files: attachments };
    garden.push(entry);
    justAddedId = id;
    if (!store("garden-v1", garden)) {
      garden.pop();
      setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z plikami");
      return;
    }
    render(); setStatus("Zapisano wpis ✓");
  } } }, "Zapisz");

  m.append(
    h("section", { cls: "box" }, title, body,
      h("div", { cls: "row" }, picker.wrap, saveBtn))
  );

  const list = h("section");
  if (!garden.length) list.append(h("p", { cls: "empty" }, "Jeszcze pusto. Zacznij od czegokolwiek."));
  const sorted = garden.slice().sort((a, b) => b.ts - a.ts);
  sorted.forEach((e, idx) => {
    if (idx > 0) list.append(sep());
    if (editingId === e.id) {
      const et = h("input", { cls: "line", type: "text", placeholder: "Tytuł (opcjonalnie)", "aria-label": "Tytuł wpisu" });
      et.value = e.title || "";
      const eb = h("textarea", { placeholder: "Pisz, co chcesz...", "aria-label": "Treść wpisu" });
      eb.value = e.body;

      let draftFiles = (e.files || []).slice();
      const filesBox = h("div", { cls: "garden-files editing-files" });
      const renderDraft = () => {
        filesBox.textContent = "";
        filesBox.style.display = draftFiles.length ? "" : "none";
        draftFiles.forEach((att, i) => {
          filesBox.append(gardenAttachmentNode(att, () => { draftFiles.splice(i, 1); renderDraft(); }));
        });
      };
      renderDraft();

      const epicker = gardenFilePicker("garden-file-edit", "＋ Dodaj zdjęcie / plik", async (files) => {
        if (!files.length) return;
        const added = await gardenPickFiles(files);
        draftFiles.push(...added);
        epicker.file.value = "";
        renderDraft();
      });

      const saveBtn = h("button", { cls: "pill", type: "button", on: { click: () => {
        const t = eb.value.trim();
        if (!t && !draftFiles.length) { setStatus("Wpis nie może być pusty"); return; }
        const prev = { title: e.title, body: e.body, files: e.files };
        e.title = et.value.trim();
        e.body = t;
        e.files = draftFiles.slice();
        if (!store("garden-v1", garden)) {
          Object.assign(e, prev);
          setStatus("Brakuje miejsca w przeglądarce, usuń część wpisów z plikami");
          return;
        }
        editingId = null;
        render();
        setStatus("Zapisano zmiany ✓");
      } } }, "Zapisz");
      const cancelBtn = h("button", { cls: "pill", type: "button", on: { click: () => { editingId = null; render(); } } }, "Anuluj");

      list.append(h("article", { cls: "card editing" },
        h("div", { cls: "post-head" },
          h("span", { cls: "post-author" }, "My Blooming Garden"),
          h("span", { cls: "meta" }, fmtDate(e.ts))
        ),
        et,
        eb,
        filesBox,
        h("div", { cls: "row" }, epicker.wrap, cancelBtn, saveBtn)
      ));
      return;
    }

    const addCls = isNew(e.id) ? " new" : "";
    if (isNew(e.id)) justAddedId = null;
    const card = h("article", { cls: "card" + addCls, "data-id": e.id },
      e.title ? h("h3", {}, e.title) : null,
      h("div", { cls: "post-head" },
        h("span", { cls: "post-author" }, "My Blooming Garden"),
        h("span", { cls: "meta" }, fmtDate(e.ts))
      )
    );
    if (e.body) card.append(h("p", {}, e.body));
    if (e.files && e.files.length) card.append(gardenFilesRow(e.files));
    card.append(h("div", { cls: "card-actions" },
      h("button", { cls: "pill", type: "button", on: { click: () => { editingId = e.id; render(); } } }, "Edytuj"),
      confirmBtn("Usuń", () => {
        garden = garden.filter(x => x.id !== e.id); store("garden-v1", garden); render();
      })
    ));
    list.append(card);
  });
  m.append(list);
}
