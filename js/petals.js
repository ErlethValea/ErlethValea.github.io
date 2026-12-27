// Płatki: maksymalnie kilka, bardzo delikatne; wyłączane przez prefers-reduced-motion
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let petalsOn = load("garden-petals", false);
if (reduceMotion) petalsOn = false;

function renderPetals() {
  document.querySelectorAll(".bg-petal").forEach(e => e.remove());
  if (!petalsOn) return;
  for (let i = 0; i < 4; i++) {
    const p = document.createElement("span");
    p.className = "bg-petal";
    p.style.left = Math.random() * 100 + "vw";
    p.style.animationDuration = (26 + Math.random() * 14) + "s";
    p.style.animationDelay = (-Math.random() * 22) + "s";
    document.body.appendChild(p);
  }
}
function applyPetalsBtn() {
  const b = $("#petals-btn");
  if (!b) return;
  b.textContent = petalsOn ? "✿ wyłącz płatki" : "✿ włącz płatki";
  b.setAttribute("aria-pressed", petalsOn ? "true" : "false");
  b.disabled = reduceMotion;
  if (reduceMotion) b.title = "Wyłączone przez ustawienie systemu (ograniczony ruch)";
}
$("#petals-btn").addEventListener("click", () => {
  if (reduceMotion) return;
  petalsOn = !petalsOn;
  store("garden-petals", petalsOn);
  renderPetals(); applyPetalsBtn();
});
renderPetals();
applyPetalsBtn();
