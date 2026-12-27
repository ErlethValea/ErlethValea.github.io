const $ = s => document.querySelector(s);

function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) {
    if (k === "on") for (const ev in props.on) e.addEventListener(ev, props.on[ev]);
    else if (k === "cls") e.className = props[k];
    else e.setAttribute(k, props[k]);
  }
  kids.flat().forEach(c => { if (c != null) e.append(c instanceof Node ? c : document.createTextNode(String(c))); });
  return e;
}
function load(key, def) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? def; } catch (e) { return def; }
}
function store(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
}
function fmtDate(ts) {
  return new Date(ts).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
}
function confirmBtn(label, onOk) {
  let armed = false;
  const b = h("button", { cls: "pill", type: "button" }, label);
  b.addEventListener("click", () => {
    if (!armed) { armed = true; b.textContent = "Na pewno?"; setTimeout(() => { armed = false; b.textContent = label; }, 3000); return; }
    onOk();
  });
  return b;
}
function readFile(f) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
}
function setStatus(msg) {
  const s = $("#status"); if (!s) return;
  s.textContent = msg;
  setTimeout(() => { if (s.textContent === msg) s.textContent = ""; }, 3500);
}
function gardenCountText(n) {
  if (n === 1) return "1 wpis w Twoim ogrodzie";
  const m = n % 10, m100 = n % 100;
  if (m >= 2 && m <= 4 && (m100 < 12 || m100 > 14)) return n + " wpisy w Twoim ogrodzie";
  return n + " wpisów w Twoim ogrodzie";
}
function isNew(id) {
  return justAddedId === id;
}

function sep() { return h("div", { cls: "list-sep" }); }
