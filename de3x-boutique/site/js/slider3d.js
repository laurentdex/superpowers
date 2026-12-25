// Slider 3D des incontournables : boucle infinie, carte centrale dominante,
// voisines inclinées, plus petites et assombries. Souris, doigt, flèches, clavier.
// Aucune lecture automatique. Animations en transform/opacity uniquement.
import { t } from './i18n.js';

const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');

export function creerSlider(racine) {
  const scene = racine.querySelector('.s3d-scene');
  const piste = racine.querySelector('.s3d-piste');
  const traits = racine.querySelector('.s3d-traits');
  const statut = racine.querySelector('.s3d-statut');
  let cartes = [];
  let courant = 0;     // index de la carte centrale
  let largeur = 300;   // largeur d'une carte, mesurée

  const n = () => cartes.length;
  const boucle = i => ((i % n()) + n()) % n();
  // Écart signé le plus court entre la carte i et la position p (boucle infinie).
  const ecart = (i, p) => { const d = (((i - p) % n()) + n()) % n(); return d > n() / 2 ? d - n() : d; };

  function placer(pos) {
    const reduit = mouvementReduit.matches;
    cartes.forEach((c, i) => {
      const d = ecart(i, pos), a = Math.abs(d), s = Math.sign(d);
      const x = s * (largeur * 0.74 * Math.min(a, 1) + largeur * 0.5 * Math.max(a - 1, 0));
      const z = -Math.min(a, 2.5) * 150;
      const rot = reduit ? 0 : -s * Math.min(a, 1) * 24;
      const echelle = 1 - 0.14 * Math.min(a, 2);
      c.style.transform = `translateX(${x.toFixed(1)}px) translateZ(${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg) scale(${echelle.toFixed(3)})`;
      c.style.opacity = a <= 2 ? '1' : String(Math.max(0, 3 - a));
      c.style.zIndex = String(100 - Math.round(a * 10));
      c.style.setProperty('--ombre', Math.min(a, 1.4) * 0.5);
      c.style.setProperty('--decal', reduit ? 0 : Math.max(-1.5, Math.min(1.5, d)));
      c.style.visibility = a < 3 ? 'visible' : 'hidden';
      c.dataset.pos = String(Math.round(d));
    });
  }

  function accessibilite() {
    cartes.forEach((c, i) => {
      const centrale = i === courant;
      c.classList.toggle('centre', centrale);
      c.setAttribute('aria-hidden', centrale ? 'false' : 'true');
      c.querySelectorAll('a, button').forEach(e => { e.tabIndex = centrale ? 0 : -1; });
    });
    [...traits.children].forEach((b, i) => {
      if (i === courant) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    const nom = cartes[courant]?.querySelector('.nom')?.textContent || '';
    statut.textContent = n() ? t('phares.statut', { nom, n: courant + 1, total: n() }) : '';
  }

  function aller(i) {
    if (!n()) return;
    courant = boucle(i);
    piste.classList.remove('glisse');
    placer(courant);
    accessibilite();
  }

  function mesurer() {
    const c = cartes[0];
    if (c && c.offsetWidth) largeur = c.offsetWidth;
    placer(courant);
  }

  /* ---------- Souris et doigt : glisser horizontal, le vertical reste à la page ---------- */
  let depart = null, aGlisse = false;
  scene.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !n()) return;
    depart = { x: e.clientX, y: e.clientY, temps: performance.now(), id: e.pointerId, actif: false };
    aGlisse = false;
  });
  scene.addEventListener('pointermove', e => {
    if (!depart || e.pointerId !== depart.id) return;
    const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
    if (!depart.actif) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { depart = null; return; } // défilement vertical
      if (Math.abs(dx) < 8) return;
      depart.actif = true;
      aGlisse = true;
      scene.setPointerCapture(e.pointerId);
      piste.classList.add('glisse');
    }
    placer(courant - dx / (largeur * 0.74));
  });
  function lacher(e) {
    if (!depart || e.pointerId !== depart.id) return;
    if (depart.actif) {
      const dx = e.clientX - depart.x;
      const vitesse = dx / Math.max(1, performance.now() - depart.temps); // px/ms
      let pas = Math.round(-dx / (largeur * 0.74));
      if (pas === 0 && (Math.abs(dx) > 30 || Math.abs(vitesse) > 0.4)) pas = -Math.sign(dx);
      aller(courant + pas);
    }
    depart = null;
  }
  scene.addEventListener('pointerup', lacher);
  scene.addEventListener('pointercancel', e => { if (depart?.actif) aller(courant); depart = null; });
  scene.addEventListener('dragstart', e => e.preventDefault());

  // Après un glissé, ou sur une voisine : pas de fiche ni de lien, la voisine vient au centre.
  piste.addEventListener('click', e => {
    const c = e.target.closest('.card');
    if (aGlisse) { e.preventDefault(); e.stopPropagation(); aGlisse = false; return; }
    if (c && !c.classList.contains('centre')) {
      e.preventDefault(); e.stopPropagation();
      aller(cartes.indexOf(c));
    }
  }, true);

  racine.querySelector('.s3d-prec').addEventListener('click', () => aller(courant - 1));
  racine.querySelector('.s3d-suiv').addEventListener('click', () => aller(courant + 1));
  racine.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); aller(courant - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); aller(courant + 1); }
  });
  addEventListener('resize', mesurer, { passive: true });
  mouvementReduit.addEventListener?.('change', () => placer(courant));

  return {
    // (Re)dessine avec de nouvelles cartes en gardant la pièce centrale (changement de langue).
    maj(nouvelles) {
      cartes = nouvelles;
      piste.replaceChildren(...cartes);
      cartes.forEach(c => c.querySelectorAll('img').forEach(img => { img.draggable = false; }));
      traits.replaceChildren(...cartes.map((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', t('phares.aller', { n: i + 1, nom: c.querySelector('.nom')?.textContent || '' }));
        b.append(document.createElement('span'));
        b.addEventListener('click', () => aller(i));
        return b;
      }));
      courant = n() ? boucle(courant) : 0;
      piste.classList.add('glisse'); // pas d'animation au premier placement
      mesurer();
      accessibilite();
      requestAnimationFrame(() => requestAnimationFrame(() => piste.classList.remove('glisse')));
    },
  };
}
