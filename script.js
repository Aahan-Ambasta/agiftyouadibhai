// ===== Utility: Grapheme‑aware typewriter =====
function splitGraphemes(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
    return Array.from(seg.segment(text), s => s.segment);
  }
  return Array.from(text);
}

function typewrite(el, text, baseSpeed = 22) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!el) return Promise.resolve();
  if (reduce || !text) { el.textContent = text || ''; return Promise.resolve(); }

  const units = splitGraphemes(text);
  el.textContent = '';
  return new Promise(resolve => {
    let i = 0;
    const step = () => {
      if (i >= units.length) return resolve();
      el.textContent += units[i++];
      const delay = /[.,!?…]/.test(units[i - 1]) ? baseSpeed * 2.2 : baseSpeed;
      setTimeout(step, delay);
    };
    setTimeout(step, 240);
  });
}

function moveCaretInsideHeadline() {
  const headline = document.getElementById('headline');
  const caret = document.querySelector('.caret');
  if (headline && caret && caret.parentElement !== headline) {
    headline.appendChild(caret);
    caret.style.verticalAlign = '-0.12em';
    caret.style.marginLeft = '0.18em';
  }
}

// ===== Entrance animations & tilt =====
function startIntro() {
  if (!window.gsap) return;
  const hero = document.getElementById('hero');
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(hero, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7 })
    .fromTo('.kitty', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.35')
    .fromTo('.coffee', { opacity: 0, y: 12 }, { opacity: 0.9, y: 0, duration: 0.6 }, '-=0.4');
}

function initTilt() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.getElementById('hero');
  if (!hero) return;
  let raf = 0;
  hero.addEventListener('pointermove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      gsap.to('.kitty', { rotationY: x * 6, rotationX: -y * 4, transformPerspective: 800, transformOrigin: 'center', duration: 0.6, ease: 'power3.out' });
    });
  });
  hero.addEventListener('pointerleave', () => {
    gsap.to('.kitty', { rotationY: 0, rotationX: 0, duration: 0.7, ease: 'power3.out' });
  });
}

// ===== Metaballs (safe if elements are missing) =====
function initMetaballs() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = document.querySelector('.metaballs');
  const group = document.querySelector('.mb-group');
  const hit = document.querySelector('.metaball-hit');
  if (!svg || !group || !hit || !window.gsap) return;

  // Visible click-through (also covered by Surprise button)
  hit.addEventListener('click', () => {
    if (reduce) { window.location.assign('messages.html'); return; }
    const vb = svg.viewBox.baseVal;
    const center = { x: vb.width / 2, y: vb.height / 2 };
    gsap.timeline({ onComplete: () => window.location.assign('messages.html') })
      .to(group.querySelectorAll('circle'), { attr: { cx: center.x, cy: center.y }, duration: 0.6, ease: 'power2.inOut', stagger: 0.02 })
      .to(group.querySelectorAll('circle'), { attr: { r: (i, t) => parseFloat(t.getAttribute('r')) * 2.2 }, duration: 0.4, ease: 'power2.in' }, '-=0.3')
      .to(svg, { opacity: 0, duration: 0.35, ease: 'sine.in' }, '-=0.05');
  });

  const vb = svg.viewBox.baseVal;
  const W = vb.width, H = vb.height;
  const colors = ['#C9A6FF', '#FF84CE', '#78E0FF'];

  // Create a few balls
  for (let i = 0; i < 6; i++) {
    const r = gsap.utils.random(22, 42);
    const cx = gsap.utils.random(r + 10, W - r - 10);
    const cy = gsap.utils.random(r + 10, H - r - 10);
    const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('r', r.toFixed(2));
    c.setAttribute('cx', cx.toFixed(2));
    c.setAttribute('cy', cy.toFixed(2));
    c.style.fill = `radial-gradient(circle at 35% 35%, ${gsap.utils.random(colors)}, ${gsap.utils.random(colors)})`;
    group.appendChild(c);

    if (!reduce) {
      gsap.to(c, {
        attr: { cx: cx + gsap.utils.random(-18, 18), cy: cy + gsap.utils.random(-12, 12) },
        duration: gsap.utils.random(4, 6), ease: 'sine.inOut', repeat: -1, yoyo: true
      });
      gsap.to(c, {
        attr: { r: r * gsap.utils.random(0.95, 1.08) },
        duration: gsap.utils.random(2.5, 4), yoyo: true, repeat: -1, ease: 'sine.inOut'
      });
    }
  }

  if (!reduce) {
    hit.addEventListener('pointermove', e => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const py = ((e.clientY - rect.top) / rect.height) * H;
      group.querySelectorAll('circle').forEach(el => {
        const cx = parseFloat(el.getAttribute('cx'));
        const cy = parseFloat(el.getAttribute('cy'));
        const dx = px - cx, dy = py - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const strength = Math.min(1, 90 / dist);
        gsap.to(el, { attr: { cx: cx + dx * 0.08 * strength, cy: cy + dy * 0.08 * strength }, duration: 0.4, ease: 'sine.out' });
      });
    });
  }
}

// ===== Notes page =====
function initNotes() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const notes = Array.from(document.querySelectorAll('.note'));
  if (!notes.length || !window.gsap) return;

  if (!reduce) {
    gsap.fromTo(notes, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out', stagger: 0.06 });
    notes.forEach(n => {
      gsap.to(n, { y: `+=${gsap.utils.random(-8, 8)}`, rotate: gsap.utils.random(-2, 2), duration: gsap.utils.random(4, 7), yoyo: true, repeat: -1, ease: 'sine.inOut' });
    });
    const hero = document.getElementById('hero');
    if (hero) {
      hero.addEventListener('pointermove', e => {
        const rect = hero.getBoundingClientRect();
        const rx = (e.clientX - rect.left) / rect.width - 0.5;
        const ry = (e.clientY - rect.top) / rect.height - 0.5;
        notes.forEach(n => {
          const depth = parseFloat(n.getAttribute('data-depth') || '0.7');
          gsap.to(n, { x: rx * 20 * depth, y: ry * 12 * depth, duration: 0.4, ease: 'sine.out' });
        });
      });
    }
  }
}

// ===== Orbs & ambience =====
function spawnOrb() {
  const wrap = document.querySelector('.orbs');
  if (!wrap || !window.gsap) return;
  const orb = document.createElement('div');
  const size = gsap.utils.random(6, 16);
  orb.className = 'orb';
  orb.style.position = 'absolute';
  orb.style.width = `${size}px`;
  orb.style.height = `${size}px`;
  orb.style.borderRadius = '50%';
  orb.style.left = `${gsap.utils.random(10, 90)}%`;
  orb.style.top = '105%';
  const color = gsap.utils.random(['#C9A6FF','#FF84CE','#78E0FF']);
  orb.style.background = `radial-gradient(circle at 30% 30%, ${color}, rgba(255,255,255,0) 60%)`;
  wrap.appendChild(orb);

  gsap.fromTo(orb,
    { y: 0, opacity: 0 },
    {
      y: gsap.utils.random(-window.innerHeight * 0.9, -window.innerHeight * 0.6),
      opacity: gsap.utils.random(0.25, 0.6),
      duration: gsap.utils.random(8, 14),
      ease: 'sine.inOut',
      onComplete: () => orb.remove()
    }
  );
}

// ===== Constellation draw & twinkle =====
function constellationIn() {
  const tl = gsap.timeline();
  tl.to('.constellation', { opacity: 1, duration: 0.8 })
    .to('.constellation-path', { strokeDashoffset: 0, duration: 2.4, ease: 'power2.out' }, 0.1)
    .to('.stars circle', {
      opacity: 1, duration: 0.6, stagger: 0.15,
      onComplete: function() {
        gsap.to(this.targets(), {
          opacity: 0.4, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut',
          stagger: { each: 0.18, from: 'random' }
        });
      }
    }, 0.6)
    .to('.constellation', { opacity: 0.28, duration: 1.2, ease: 'sine.out' }, '>-0.2');
  return tl;
}

// ===== Ink reveal (timeline to avoid chaining errors) =====
function inkReveal() {
  const el = document.querySelector('.ink-reveal');
  if (!el || !window.gsap) return;
  const tl = gsap.timeline();
  tl.to(el, { opacity: 1, duration: 0.2 })
    .to({}, {
      duration: 2.2,
      onUpdate() {
        const p = this.progress();
        const r = Math.round(100 + p * 140);
        const mask = `radial-gradient(circle ${r}px at 50% 60%, black 60%, transparent 62%)`;
        el.style.webkitMaskImage = mask;
        el.style.maskImage = mask;
      }
    }, 0);
  return tl;
}

// ===== Page bootstrap =====
document.addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.page || 'home';

  if (page === 'home') {
    moveCaretInsideHeadline();
    const headline = document.getElementById('headline');
    const subline = document.getElementById('subline');
    const aftershock = document.querySelector('.aftershock');
    const ink = document.querySelector('.ink-reveal');

    const hText = headline?.dataset.text || '';
    const sText = subline?.dataset.text || '';
    const aText = aftershock?.dataset.text || 'Because you deserve a little magic every day.';

    startIntro();
    initTilt();
    setInterval(spawnOrb, 1300);

    await typewrite(headline, hText, 20);
    await new Promise(r => setTimeout(r, 160));
    await typewrite(subline, sText, 16);

    if (aftershock) {
      aftershock.style.opacity = 1;
      aftershock.style.filter = 'blur(0px)';
      await typewrite(aftershock, aText, 16);
      await new Promise(r => setTimeout(r, 1400));
      gsap.to(aftershock, { opacity: 0, filter: 'blur(6px)', duration: 1.6, ease: 'sine.inOut' });
    }

    constellationIn();
    setTimeout(() => { if (ink) inkReveal(); }, 900);

    // Optional: keep metaballs interactive (safe guards included)
    initMetaballs();
  }

  if (page === 'messages') {
    startIntro();
    constellationIn();
    setInterval(spawnOrb, 1600);
    initNotes();
  }
});
