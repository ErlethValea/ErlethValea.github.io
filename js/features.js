// Kwiat przy kliknięciu
document.addEventListener("click", e => {
  const btn = e.target.closest("button.pill, .topnav button, .petals-btn");
  if (!btn) return;
  const s = document.createElement("span");
  s.className = "bloom-pop";
  s.textContent = "✿";
  const r = btn.getBoundingClientRect();
  s.style.left = (e.clientX || r.left + r.width / 2) + "px";
  s.style.top = ((e.clientY || r.top) - 6) + "px";
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 700);
});

// Odliczanie do wiosny (21 marca)
(function () {
  const now = new Date();
  let spring = new Date(now.getFullYear(), 2, 21);
  if (now > spring) spring = new Date(now.getFullYear() + 1, 2, 21);
  $("#spring-days").textContent = Math.ceil((spring - now) / 86400000);
})();
