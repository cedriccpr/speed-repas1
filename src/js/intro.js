// Animation d'ouverture : « Bienvenue chez » apparaît, un livreur à moto traverse
// l'écran en révélant « Speed Repas », puis l'écran s'ouvre en deux comme une porte.

const RIDE_DELAY = 1500; // ms avant l'arrivée du livreur
const SPEED = 2.2; // vitesse, en largeurs de moto par seconde (constante)
const HOLD = 900; // ms de pause sur le titre complet avant l'ouverture de la porte
const SAFETY = 15000; // ouverture forcée si quelque chose bloque

function letters(text, delay) {
  return [...text]
    .map((ch, i) => {
      const d = (delay + i * 0.06).toFixed(2);
      return `<span class="ltr" style="animation-delay:${d}s">${ch === " " ? "&nbsp;" : ch}</span>`;
    })
    .join("");
}

export function initIntro() {
  const intro = document.getElementById("intro");
  const run = document.getElementById("run");
  const title = document.getElementById("runTxt");
  const bike = document.getElementById("bike");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.getElementById("l1").innerHTML = letters("Bienvenue chez", 0.2);

  let finished = false;
  let frame = 0;

  // Le titre est dévoilé de gauche à droite, juste derrière la caisse du livreur.
  function ride() {
    const textWidth = title.offsetWidth;
    const bikeWidth = bike.getBoundingClientRect().width; // le SVG n'a pas de offsetWidth
    const { left } = run.getBoundingClientRect();
    const from = -left - bikeWidth;
    const to = window.innerWidth - left + 20;
    const duration = ((to - from) / (bikeWidth * SPEED)) * 1000;
    const start = performance.now();
    let lastPuff = 0;

    bike.style.visibility = "visible";

    function step(now) {
      if (finished) return;
      const p = Math.min((now - start) / duration, 1);
      const x = from + (to - from) * p;
      const revealed = Math.min(Math.max(x + bikeWidth * 0.3, 0), textWidth);

      const bump = Math.sin(now / 45) * 1.4; // léger tangage de la moto
      bike.style.transform = `translate(${x}px, ${bump}px)`;
      title.style.clipPath = `inset(-30% ${textWidth - revealed}px -30% 0)`;

      if (now - lastPuff > 70 && x > -bikeWidth * 0.5 && x < textWidth) {
        lastPuff = now;
        smoke(Math.max(x + bikeWidth * 0.1, 0));
      }

      if (p < 1) {
        frame = requestAnimationFrame(step);
      } else {
        title.style.clipPath = "none";
        bike.style.visibility = "hidden";
        setTimeout(openDoors, HOLD);
      }
    }
    frame = requestAnimationFrame(step);
  }

  // Petit nuage de poussière laissé derrière la moto.
  function smoke(x) {
    const puff = document.createElement("i");
    puff.className = "puff";
    puff.style.left = `${x}px`;
    run.appendChild(puff);
    setTimeout(() => puff.remove(), 750);
  }

  // Porte : le titre s'efface, puis les deux panneaux s'écartent.
  function openDoors() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    title.style.clipPath = "none";
    intro.classList.add("leaving");
    setTimeout(() => intro.classList.add("open"), reduced ? 0 : 350);
    setTimeout(() => intro.remove(), reduced ? 700 : 1700);
  }

  intro.onclick = openDoors;
  document.getElementById("skip").onclick = openDoors;

  if (reduced) {
    title.style.clipPath = "none";
    bike.style.display = "none";
    setTimeout(openDoors, 1500);
    return;
  }

  setTimeout(ride, RIDE_DELAY);
  setTimeout(openDoors, SAFETY);
}
