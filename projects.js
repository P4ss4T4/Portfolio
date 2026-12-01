 // Gemeinsames Script für alle Projekt-Scroll-Seiten:
// - Überschrift "Projekt 1 →" öffnet den eigentlichen Eintrag (Detailseite)
// - Klick aufs Bild: öffnet ebenfalls den Eintrag (wie die Überschrift);
//   nur ohne Überschrift-Link springt es zum nächsten Projekt
// - Scroll-Hinweis unten + Punkte rechts (nur wenn es mehrere Projekte gibt)

(() => {
  // nur Projekte, die angezeigt werden (Abschnitte ohne Bild sind per CSS versteckt)
  const sections = [...document.querySelectorAll(".project")].filter(
    (s) => getComputedStyle(s).display !== "none"
  );
  if (!sections.length) return;

  // Videos (.videos video): abspielen, wenn sichtbar, sonst pausieren.
  // Handy-sicher: stumm + inline per Script erzwingen; blockiert der Browser
  // das automatische Abspielen (z. B. iPhone im Stromsparmodus), bekommt das
  // Video die normalen Bedienelemente, damit man es antippen kann.
  const videos = document.querySelectorAll(".videos video");
  if (videos.length) {
    const tryPlay = (v) => {
      const p = v.play();
      if (p && p.catch) {
        p.catch(() => {
          v.controls = true;
        });
      }
    };
    videos.forEach((v) => {
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
    });
    const vo = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) tryPlay(e.target);
          else e.target.pause();
        });
      },
      { threshold: 0.1 }
    );
    videos.forEach((v) => vo.observe(v));
  }

  // Punkte rechts: bei mehr als 4 Einträgen nur 3 normale Punkte + 1 kleiner
  // (der nächste). Geht man einen runter, rückt alles einen nach oben und der
  // kleine Punkt wächst animiert zum normalen Punkt (Animation in projects.css).
  // Am Ende steht der kleine Punkt oben (für den vorherigen).
  const MAX_DOTS = 3;
  const DOT_STEP = 17; // Punktgröße 7px + Abstand 10px
  function windowDots(buttons, active) {
    const n = buttons.length;
    const box = buttons[0] && buttons[0].parentElement;
    if (n <= MAX_DOTS + 1) {
      if (box) box.classList.remove("dots-windowed");
      buttons.forEach((b) => b.classList.remove("dot-hidden", "dot-small"));
      return;
    }
    box.classList.add("dots-windowed");
    const start = Math.min(Math.max(active, 0), n - MAX_DOTS);
    const end = start + MAX_DOTS - 1;
    const small = end + 1 < n ? end + 1 : start - 1;
    const top = Math.min(start, small); // oberster sichtbarer Punkt
    box.style.setProperty("--shift", -top * DOT_STEP + "px");
    buttons.forEach((b, i) => {
      b.classList.toggle("dot-small", i === small);
      b.classList.toggle("dot-hidden", (i < start || i > end) && i !== small);
    });
  }

  sections.forEach((section, i) => {
    const photo = section.querySelector(".photo");
    const link = section.querySelector("h2 a");
    if (!photo) return;

    if (link) {
      // Klick aufs Foto öffnet immer das Projekt (wie die Überschrift)
      photo.classList.add("clickable");
      photo.addEventListener("click", () => {
        window.location.href = link.href;
      });
    } else if (sections.length > 1) {
      // ohne Projekt-Link: weiter zum nächsten Projekt
      photo.classList.add("clickable");
      photo.addEventListener("click", () => {
        const next = sections[i + 1] || sections[0];
        next.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  });

  // Nur ein Projekt, aber Videos darunter: Punkte rechts zeigen,
  // wo man ist und wie viel noch kommt (kein Scroll-Hinweis)
  if (sections.length < 2 && videos.length) {
    // Punkte rechts: einer fürs Cover, einer pro Video
    const stops = [sections[0].querySelector(".project-body") || sections[0], ...videos];
    const dots = document.createElement("div");
    dots.className = "dots";
    const buttons = stops.map((el, i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", i === 0 ? "Cover" : "Video " + i);
      b.addEventListener("click", () =>
        i === 0
          ? window.scrollTo({ top: 0, behavior: "smooth" })
          : el.scrollIntoView({ behavior: "smooth", block: "center" })
      );
      dots.appendChild(b);
      return b;
    });
    document.body.appendChild(dots);

    const update = () => {
      // aktiv = Element, dessen Mitte der Fenstermitte am nächsten ist
      const mid = window.innerHeight / 2;
      let best = 0,
        dist = Infinity;
      stops.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      // ganz unten angekommen = letzter Punkt
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2)
        best = stops.length - 1;
      buttons.forEach((b, i) => b.classList.toggle("active", i === best));
      windowDots(buttons, best);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return;
  }

  if (sections.length < 2) return; // nur ein Projekt -> keine Punkte

  // Scroll-Hinweis (animierte Linie unten) wurde entfernt.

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
    windowDots(buttons, index);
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
