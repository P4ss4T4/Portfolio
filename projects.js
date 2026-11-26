 // Gemeinsames Script für alle Projekt-Scroll-Seiten:
// - Überschrift "Projekt 1 →" öffnet den eigentlichen Eintrag (Detailseite)
// - Klick aufs Bild: nächstes Projekt (beim letzten zurück zum ersten);
//   gibt es nur ein Projekt, öffnet das Bild direkt den Eintrag
// - Scroll-Hinweis unten + Punkte rechts (nur wenn es mehrere Projekte gibt)

(() => {
  // nur Projekte, die angezeigt werden (Abschnitte ohne Bild sind per CSS versteckt)
  const sections = [...document.querySelectorAll(".project")].filter(
    (s) => getComputedStyle(s).display !== "none"
  );
  if (!sections.length) return;

  sections.forEach((section, i) => {
    const photo = section.querySelector(".photo");
    const link = section.querySelector("h2 a");
    if (!photo) return;

    if (sections.length > 1) {
      photo.classList.add("clickable");
      photo.addEventListener("click", () => {
        const next = sections[i + 1] || sections[0];
        next.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (link) {
      photo.classList.add("clickable");
      photo.addEventListener("click", () => {
        window.location.href = link.href;
      });
    }
  });

  if (sections.length < 2) return; // nichts zum Scrollen -> kein Hinweis

  // Scroll-Hinweis (animierte Linie)
  const hint = document.createElement("div");
  hint.className = "scroll-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.innerHTML = "<span>Scroll</span><i></i>";
  document.body.appendChild(hint);

  // Punkte rechts
  const dots = document.createElement("div");
  dots.className = "dots";
  const buttons = sections.map((section, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Projekt " + (i + 1));
    b.addEventListener("click", () =>
      section.scrollIntoView({ behavior: "smooth", block: "start" })
    );
    dots.appendChild(b);
    return b;
  });
  document.body.appendChild(dots);

  function setActive(index) {
    buttons.forEach((b, i) => b.classList.toggle("active", i === index));
    // beim letzten Projekt braucht es keinen Scroll-Hinweis mehr
    hint.classList.toggle("hidden", index === sections.length - 1);
  }
  setActive(0);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(sections.indexOf(entry.target));
      });
    },
    { threshold: 0.6 }
  );
  sections.forEach((s) => observer.observe(s));
})();
