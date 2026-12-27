// Motyw
const tBtn = $("#theme-btn");
function applyTheme(t) {
  if (t) document.documentElement.setAttribute("data-theme", t);
  const dark = document.documentElement.getAttribute("data-theme") === "dark"
    || (!document.documentElement.hasAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
  tBtn.textContent = dark ? "☀" : "☾";
}
applyTheme(load("garden-theme", ""));
tBtn.addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  store("garden-theme", document.documentElement.getAttribute("data-theme"));
});
