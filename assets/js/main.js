document.documentElement.classList.remove('no-js');

// Mobile menu toggle.
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
      toggle.focus();
    }
  });
}

// Inquiry buttons: <a class="inquire" data-title="Flying Souls">Inquire about this piece</a>
// Opens an email to Nathalie with the painting's title and page already filled in.
const INQUIRY_EMAIL = 'ngribinski@gmail.com';
function wireInquiry(link) {
  const title = link.dataset.title;
  const subject = `Inquiry: "${title}"`;
  const body = `Hello Nathalie,\n\nI'm interested in your painting "${title}" (${location.href}).\n\nCould you tell me more about its availability and price?\n\nThank you,\n`;
  link.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if (!link.getAttribute('aria-label')) {
    link.setAttribute('aria-label', `Inquire about "${title}" by email`);
  }
}
document.querySelectorAll('.inquire[data-title]').forEach(wireInquiry);

// Contact form. With data-endpoint set (a form service URL) it sends the message there;
// otherwise it opens the visitor's email app addressed to Nathalie with everything filled in.
const contactForm = document.querySelector('.contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = contactForm.querySelector('.form-error');
    const ok = contactForm.querySelector('.form-success');
    if (!contactForm.checkValidity()) { err.hidden = false; contactForm.querySelector(':invalid')?.focus(); return; }
    err.hidden = true;
    const data = new FormData(contactForm);
    const name = `${data.get('first_name')} ${data.get('last_name')}`.trim();
    const endpoint = contactForm.dataset.endpoint;
    if (endpoint) {
      const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } }).catch(() => null);
      if (res && res.ok) { contactForm.reset(); ok.hidden = false; return; }
    }
    const subject = `Message from ${name} (nathaliegribinski.art)`;
    const body = `${data.get('message')}\n\n${name}\n${data.get('email')}`;
    location.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

// Click a painting to see it larger, with its caption and inquiry button.
const artImages = document.querySelectorAll('.art-grid .artwork img');
if (artImages.length) {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', 'Enlarged painting');
  box.innerHTML = '<button class="lightbox-close" type="button" aria-label="Close">×</button>' +
    '<button class="lightbox-prev" type="button" aria-label="Previous painting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button class="lightbox-next" type="button" aria-label="Next painting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<div class="lightbox-inner">' +
      '<div class="lightbox-main"><div class="lightbox-stage"><img alt=""></div><div class="lightbox-thumbs"></div></div>' +
      '<div class="lightbox-caption"></div>' +   // title, details and description, on the right
    '</div>';
  document.body.appendChild(box);
  const bigImg = box.querySelector('img');
  const thumbs = box.querySelector('.lightbox-thumbs');
  const caption = box.querySelector('.lightbox-caption');

  // Extra photos (other views, details) listed in data-gallery="url url ...".
  const showThumbs = (img, title) => {
    thumbs.innerHTML = '';
    const extra = (img.dataset.gallery || '').split(' ').filter(Boolean);
    thumbs.hidden = extra.length === 0;
    if (!extra.length) return;
    [img.getAttribute('src'), ...extra].forEach((src, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lightbox-thumb';
      b.setAttribute('aria-label', n === 0 ? `${title}: main view` : `${title}: photo ${n + 1}`);
      if (n === 0) b.setAttribute('aria-current', 'true');
      const t = document.createElement('img');
      t.src = src; t.alt = ''; t.loading = 'lazy';
      b.append(t);
      b.addEventListener('click', () => {
        resetZoom();
        bigImg.src = src;
        thumbs.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current'));
        b.setAttribute('aria-current', 'true');
      });
      thumbs.append(b);
    });
  };
// Second zoom: click (or tap) the enlarged painting to see it twice as big;
// move the mouse (or drag a finger) to look around; click again to zoom back out.
const ZOOM = 2.2;
const stage = box.querySelector('.lightbox-stage');
bigImg.tabIndex = 0;
bigImg.setAttribute('role', 'button');
bigImg.setAttribute('aria-label', 'Zoom in on the painting');
const aim = (e) => {
  const r = stage.getBoundingClientRect();
  const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
  const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
  bigImg.style.transformOrigin = `${x}% ${y}%`;
};
const setZoom = (on, e) => {
  stage.classList.toggle('is-zoomed', on);
  bigImg.style.transform = on ? `scale(${ZOOM})` : '';
  bigImg.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in on the painting');
  if (on && e && 'clientX' in e) aim(e);
  if (!on) bigImg.style.transformOrigin = '';
};
const resetZoom = () => setZoom(false);
bigImg.addEventListener('click', (e) => { e.stopPropagation(); setZoom(!stage.classList.contains('is-zoomed'), e); });
bigImg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoom(!stage.classList.contains('is-zoomed')); } });
stage.addEventListener('pointermove', (e) => { if (stage.classList.contains('is-zoomed')) aim(e); });
box.addEventListener('close', resetZoom);
  box.querySelector('.lightbox-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox-inner') || e.target.classList.contains('lightbox-stage') || e.target.classList.contains('lightbox-main')) box.close(); });
  // Orange arrow on the right (or the → key): next painting on this page.
  const opens = [];
  let current = 0;
  const showNext = () => opens[(current + 1) % opens.length]();
  const showPrev = () => opens[(current - 1 + opens.length) % opens.length]();
  box.querySelector('.lightbox-next').addEventListener('click', showNext);
  box.querySelector('.lightbox-prev').addEventListener('click', showPrev);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); showNext(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); showPrev(); }
  });
  artImages.forEach((img, i) => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    const open = () => {
      const fig = img.closest('figure');
      resetZoom();
      bigImg.src = img.src;
      bigImg.alt = img.alt;
      const title = fig.querySelector('.artwork-title')?.textContent || '';
      showThumbs(img, title);
      caption.innerHTML = '';
      const t = document.createElement('h2'); t.className = 'lightbox-title'; t.textContent = title; caption.append(t);
      fig.querySelectorAll('.artwork-meta').forEach((m) => {
        const p = document.createElement('p'); p.className = 'lightbox-meta'; p.textContent = m.textContent; caption.append(p);
      });
      // The painting's description from the old website, when it has one.
      const desc = fig.querySelector('.artwork-description');
      if (desc) {
        const d = document.createElement('div'); d.className = 'lightbox-description'; d.innerHTML = desc.innerHTML; caption.append(d);
      }
      const sold = fig.querySelector('.artwork-sold');
      if (sold) caption.append(sold.cloneNode(true));
      const inquire = fig.querySelector('.inquire');
      if (inquire) caption.append(inquire.cloneNode(true));
      // Digital illustrations open on their own navy background.
      box.classList.toggle('lightbox--navy', !!img.closest('#carnival, #monsters'));
      if (!box.open) box.showModal();
      current = i;
    };
    opens.push(open);
    img.addEventListener('click', open);
    img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

// Palettes: point at (or tap) a palette and little dabs of paint appear on it,
// in the colors of the painting it shows.
const palettes = document.querySelectorAll('.tiles--palette .tile, .series-thumb');
if (palettes.length) {
  // Spots on the palette (in % of its box), like paint squeezed around the rim.
  const SPOTS = [[34, 18], [55, 12], [74, 19], [86, 36], [88, 57], [78, 76], [59, 86]];
  const SHAPES = ['58% 42% 55% 45% / 52% 60% 40% 48%', '45% 55% 40% 60% / 60% 45% 55% 40%',
    '62% 38% 50% 50% / 45% 55% 45% 55%', '50% 50% 62% 38% / 55% 40% 60% 45%'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The most vivid, distinct colors of a picture.
  const colorsOf = (img) => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data; const all = [];
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      all.push({ r, g, b, s: (max - min) * (max / 255) });
    }
    all.sort((a, b) => b.s - a.s);
    const picked = [];
    for (const p of all) {
      if (picked.every((q) => Math.abs(q.r - p.r) + Math.abs(q.g - p.g) + Math.abs(q.b - p.b) > 110)) picked.push(p);
      if (picked.length === SPOTS.length) break;
    }
    while (picked.length < SPOTS.length) picked.push(picked[picked.length % Math.max(1, picked.length)] || { r: 234, g: 95, b: 26 });
    return picked.map((p) => `rgb(${p.r},${p.g},${p.b})`);
  };

  const addDabs = (link) => {
    const img = link.querySelector('img');
    const box = link.querySelector('.tile-media') || link;
    if (!img || box.querySelector('.paint-dabs')) return;
    const make = () => {
      let colors; try { colors = colorsOf(img); } catch (e) { return; }
      const wrap = document.createElement('span'); wrap.className = 'paint-dabs'; wrap.setAttribute('aria-hidden', 'true');
      SPOTS.forEach(([left, top], n) => {
        const dab = document.createElement('span'); dab.className = 'paint-dab';
        dab.style.cssText = `left:${left}%;top:${top}%;--dab:${colors[n]};border-radius:${SHAPES[n % SHAPES.length]};transition-delay:${n * 45}ms`;
        wrap.append(dab);
      });
      box.append(wrap);
    };
    if (img.complete && img.naturalWidth) make(); else img.addEventListener('load', make, { once: true });
  };
  palettes.forEach((link) => {
    addDabs(link);
    // A tap or click shows the paint for a moment, then opens the page.
    link.addEventListener('click', (e) => {
      if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || link.dataset.go === '1') { delete link.dataset.go; return; }
      e.preventDefault();
      link.classList.add('is-painting');
      setTimeout(() => { link.dataset.go = '1'; link.click(); }, 420);
      setTimeout(() => link.classList.remove('is-painting'), 1500);
    });
  });
}
