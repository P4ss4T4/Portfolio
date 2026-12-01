// Videos mit data-tap-controls: Player-Leiste (Play/Pause, Zeit, Vollbild)
// ist versteckt und erscheint erst, wenn man aufs Video tippt/klickt.
// Nach 3 Sekunden ohne Berührung verschwindet sie wieder (solange das Video läuft).
// Hat der Browser das automatische Abspielen blockiert, startet der Tipp das Video.
(() => {
  document.querySelectorAll("video[data-tap-controls]").forEach((v) => {
    let timer;
    v.controls = false;

    const hideLater = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!v.paused) v.controls = false;
      }, 3000);
    };

    v.addEventListener("click", () => {
      if (v.paused) v.play().catch(() => {});
      v.controls = true;
      hideLater();
    });

    // Bedienung über die Leiste hält sie offen
    v.addEventListener("pause", () => clearTimeout(timer));
    v.addEventListener("play", () => {
      if (v.controls) hideLater();
    });
  });
})();
