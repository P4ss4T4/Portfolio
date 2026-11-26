// Generative Linienform: wenige lose Schleifen im 3D-Raum,
// die sich langsam verformen, drehen und ineinanderlaufen. Keine Buchstaben.

(() => {
  const canvas = document.getElementById("shape");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // ---- Einstellungen (hier kannst du spielen) ----
  const CURVES = 6;            // Anzahl der Linien
  const POINTS = 600;          // Glätte pro Linie
  const SPEED = 0.12;          // Basis-Geschwindigkeit der Verformung
  const ROTATION = 0.06;       // Basis-Geschwindigkeit der 3D-Drehung
  const SIZE = 0.27;           // Größe relativ zur kleineren Fensterseite
  const TOP_BAR = 60;          // Höhe deiner Menüzeile oben (Form sitzt darunter mittig)
  const PERSPECTIVE = 2.6;     // höher = flacher, niedriger = stärkere Tiefe
  const LINE_COLOR = "255,255,255";
  const ALPHA_MIN = 0.07;
  const ALPHA_MAX = 0.17;
  const LINE_WIDTH = 0.8;
  const SEED = 7;              // andere Zahl = andere Form
  const SHRINK_AMOUNT = 0.18;  // wie stark sich die Form bei offenem Dropdown zusammenzieht

  let shrink = 0;              // 0 = normal, 1 = zusammengezogen (weich animiert)

  // ---- Regler (links unten) ----
  const controls = document.createElement("div");
  controls.className = "shape-controls";
  controls.innerHTML = `
    <label>Rotation <input type="range" id="ctrl-rot" min="0" max="4" step="0.01" value="1"></label>
    <label>Frequency <input type="range" id="ctrl-freq" min="0" max="4" step="0.01" value="1"></label>
    <label>Tilt <input type="range" id="ctrl-tilt" min="-3.14" max="3.14" step="0.01" value="0"></label>
  `;
  document.body.appendChild(controls);
  const rotInput = controls.querySelector("#ctrl-rot");
  const freqInput = controls.querySelector("#ctrl-freq");
  const tiltInput = controls.querySelector("#ctrl-tilt");

  // kleiner deterministischer Zufallsgenerator
  function rng(seed) {
    let s = seed * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }
  const rand = rng(SEED);
  const between = (a, b) => a + (b - a) * rand();
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const curves = Array.from({ length: CURVES }, () => ({
    scale: between(0.45, 1.1),
    ox: between(-0.35, 0.35),
    oy: between(-0.3, 0.3),
    alpha: between(ALPHA_MIN, ALPHA_MAX),
    fx: [1, pick([2, 3])],
    fy: [pick([1, 2]), pick([3, 4])],
    fz: [pick([1, 2]), pick([2, 3])],
    ax: [between(0.6, 1), between(0.15, 0.5)],
    ay: [between(0.6, 1), between(0.1, 0.45)],
    az: [between(0.4, 0.9), between(0.1, 0.4)],
    px: [between(0, 6.28), between(0, 6.28)],
    py: [between(0, 6.28), between(0, 6.28)],
    pz: [between(0, 6.28), between(0, 6.28)],
    sp: [between(0.6, 1.4), between(-1.2, 1.2)],
    rot: between(0.5, 1.5) * (rand() > 0.5 ? 1 : -1),
    tilt: between(0, 6.28),
  }));

  let w = 0, h = 0, dpr = 1;
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  let lastTime = null;
  let rotClock = 0;   // läuft mit Rotation-Regler
  let morphClock = 0; // läuft mit Frequenz-Regler
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => {
    targetX = (e.clientX / w - 0.5) * 2;
    targetY = (e.clientY / h - 0.5) * 2;
  });

  function draw(time) {
    const dt = lastTime === null ? 0 : (time - lastTime) * 0.001;
    lastTime = time;

    // Uhren laufen mit den Reglern weiter, ohne zu springen
    // Dropdown offen? -> Form zieht sich leicht zusammen und bleibt stehen
    const dropdownOpen = !!document.querySelector(".dropdown-content.open");
    const k = 1 - Math.exp(-dt * 4);
    shrink += ((dropdownOpen ? 1 : 0) - shrink) * k;
    const motion = 1 - shrink; // 1 = bewegt sich, 0 = steht still

    rotClock += dt * parseFloat(rotInput.value) * motion;
    morphClock += dt * parseFloat(freqInput.value) * motion;
    const manualTilt = parseFloat(tiltInput.value);

    const ts = morphClock * SPEED;

    mouseX += (targetX * motion - mouseX) * 0.03;
    mouseY += (targetY * motion - mouseY) * 0.03;

    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineJoin = "round";

    // Mitte der freien Fläche unterhalb der Menüzeile
    const areaH = h - TOP_BAR;
    const cx = w / 2;
    const cy = TOP_BAR + areaH / 2;
    const R = Math.min(w, areaH) * SIZE * (1 - SHRINK_AMOUNT * shrink);

    for (const c of curves) {
      ctx.strokeStyle = `rgba(${LINE_COLOR},${c.alpha})`;
      ctx.beginPath();

      const ay = rotClock * ROTATION * c.rot + c.tilt + mouseX * 0.25 + manualTilt;
      const ax = rotClock * ROTATION * 0.7 * c.rot + c.tilt * 0.5 + mouseY * 0.25;
      const cosY = Math.cos(ay), sinY = Math.sin(ay);
      const cosX = Math.cos(ax), sinX = Math.sin(ax);

      for (let s = 0; s <= POINTS; s++) {
        const u = (s / POINTS) * Math.PI * 2;

        const x =
          c.ax[0] * Math.sin(c.fx[0] * u + c.px[0] + ts * c.sp[0]) +
          c.ax[1] * Math.sin(c.fx[1] * u + c.px[1] + ts * c.sp[1]);
        const y =
          c.ay[0] * Math.sin(c.fy[0] * u + c.py[0] + ts * c.sp[1]) +
          c.ay[1] * Math.sin(c.fy[1] * u + c.py[1] + ts * c.sp[0]);
        const z =
          c.az[0] * Math.sin(c.fz[0] * u + c.pz[0] + ts * c.sp[0]) +
          c.az[1] * Math.sin(c.fz[1] * u + c.pz[1] - ts * c.sp[1]);

        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y1 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const p = PERSPECTIVE / (PERSPECTIVE - z2 * 0.8);
        const px = cx + (x1 * c.scale + c.ox) * R * p;
        const py = cy + (y1 * c.scale + c.oy) * R * p;

        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    if (!reduceMotion) requestAnimationFrame(draw);
  }

  // Bei reduzierter Bewegung: Regler lösen ein Neuzeichnen aus
  if (reduceMotion) {
    [rotInput, freqInput, tiltInput].forEach((el) =>
      el.addEventListener("input", () => requestAnimationFrame(draw))
    );
  }

  resize();
  requestAnimationFrame(draw);
})();
