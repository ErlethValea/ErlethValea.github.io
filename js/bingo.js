/* Bingo 2027 (strona Home): zdjęcie planszy + klikalne kafelki do skreślania.
   Stan skreśleń zapisywany w localStorage ("bingo-v1"). */
const BINGO_TILES = [
  "Zrobię Prawo Jazdy",
  "Domi zrobi prawo jazdy",
  "Poprawię Wdowę",
  "Zrobimy kwalifikacje do nowego zawodu",
  "Pojedziemy w góry/Nad morze",
  "Przeczytam 10 książek",
  "Schudnę 10 kilogramów",
  "Weźmiemy ślub",
  "Pojedziemy na wycieczkę rowerową",
  "Kupimy samochód",
  "Adoptujemy zwierzaka",
  "Zmienimy pracę"
];

let bingoState = load("bingo-v1", {});

function renderBingo(m) {
  const section = h("section", { cls: "bingo", "aria-label": "Bingo 2027" });
  const inner = h("div", { cls: "bingo-inner" });
  inner.append(h("img", { cls: "bingo-photo", src: "bingo 2027/Bingo 2027.png", alt: "Bingo 2027", loading: "lazy" }));

  /* przezroczyste przyciski nałożone na kratki ze zdjęcia (współrzędne w CSS: .bingo-grid) */
  const grid = h("div", { cls: "bingo-grid" });
  BINGO_TILES.forEach((text, i) => {
    const done = !!bingoState[i];
    const btn = h("button", {
      cls: "bingo-tile" + (done ? " done" : ""),
      type: "button",
      "aria-label": text,
      "aria-pressed": done ? "true" : "false",
      title: text
    }, text);

    btn.addEventListener("click", () => {
      const on = !bingoState[i];
      if (on) bingoState[i] = true; else delete bingoState[i];
      store("bingo-v1", bingoState);
      btn.classList.toggle("done", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    grid.append(btn);
  });

  inner.append(grid);
  section.append(inner);
  m.append(section);
}
