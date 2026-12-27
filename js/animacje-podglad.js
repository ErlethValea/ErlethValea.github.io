document.querySelectorAll(".anim-4").forEach(btn => {
  btn.addEventListener("click", e => {
    for (let i = 0; i < 6; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
      const dist = 22 + Math.random() * 18;
      p.style.left = e.clientX + "px";
      p.style.top = e.clientY + "px";
      p.style.setProperty("--tx", Math.cos(angle) * dist + "px");
      p.style.setProperty("--ty", Math.sin(angle) * dist + "px");
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 600);
    }
  });
});
document.querySelectorAll(".anim-8").forEach(btn => {
  btn.addEventListener("click", e => {
    const s = document.createElement("span");
    s.className = "bloom-pop";
    s.textContent = "✿";
    s.style.left = e.clientX + "px";
    s.style.top = (e.clientY - 6) + "px";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 700);
  });
});
