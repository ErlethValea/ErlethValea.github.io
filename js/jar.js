// Słoik dobrych chwil
const jar = load("garden-jar-v1", []);
let lastPick = load("garden-jar-last", null);

function jarCountText(n) {
  if (n === 0) return "słoik jest pusty";
  if (n === 1) return "1 dobra chwila w słoiku";
  const m = n % 10, m100 = n % 100;
  if (m >= 2 && m <= 4 && (m100 < 12 || m100 > 14)) return n + " dobre chwile w słoiku";
  return n + " dobrych chwil w słoiku";
}
function jarOut(msg, isNew) {
  const o = $("#jar-out"); o.textContent = msg; o.classList.remove("new");
  if (isNew) { void o.offsetWidth; o.classList.add("new"); }
}
function jarRenderCount() {
  const c = $("#jar-count");
  if (c) c.textContent = jarCountText(jar.length);
}
function jarShowLast() {
  if (lastPick) jarOut("ostatnio: „" + lastPick + "”", false);
}
$("#jar-add").addEventListener("click", () => {
  const inp = $("#jar-in"), v = inp.value.trim(); if (!v) return;
  jar.push(v); store("garden-jar-v1", jar);
  inp.value = ""; jarRenderCount(); jarOut("Wrzucono do słoika (" + jar.length + ")", true);
});
$("#jar-pick").addEventListener("click", () => {
  if (!jar.length) { jarOut("Słoik jest jeszcze pusty.", true); return; }
  lastPick = jar[Math.floor(Math.random() * jar.length)];
  store("garden-jar-last", lastPick);
  jarOut("„" + lastPick + "”", true);
});
$("#jar-in").addEventListener("keydown", e => { if (e.key === "Enter") $("#jar-add").click(); });
jarRenderCount();
jarShowLast();
