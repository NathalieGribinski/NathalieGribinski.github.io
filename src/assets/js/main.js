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
    const extraSm = (img.dataset.gallerySm || '').split(' ').filter(Boolean);
    thumbs.hidden = extra.length === 0;
    if (!extra.length) return;
    // Small pictures in the strip use the light copies; clicking one shows the full-quality original.
    const smalls = [img.getAttribute('src'), ...extra.map((u, k) => extraSm[k] || u)];
    [img.dataset.full || img.getAttribute('src'), ...extra].forEach((src, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lightbox-thumb';
      b.setAttribute('aria-label', n === 0 ? `${title}: main view` : `${title}: photo ${n + 1}`);
      if (n === 0) b.setAttribute('aria-current', 'true');
      const t = document.createElement('img');
      t.src = smalls[n]; t.alt = ''; t.loading = 'lazy';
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
      bigImg.src = img.dataset.full || img.src;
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

// Palettes: point at (or tap) a palette and its paint runs out of it in drips,
// carrying the painting's own texture and colors.
const palettes = document.querySelectorAll('.tiles--palette .tile, .series-thumb');
if (palettes.length) {
  // Where drips leave the palette (x %, y % of the box, along its lower edge), their width and length (% of box).
  const DRIPS = [[37, 86, 6, 6], [46, 94, 8, 12], [55, 95, 5, 7], [64, 93, 9, 15], [74, 88, 5.5, 8], [83, 79, 7.5, 11], [90, 66, 4.5, 6]];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 100;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const build = (link) => {
    const img = link.querySelector('img');
    const box = link.querySelector('.tile-media') || link;
    if (!img || box.querySelector('.paint-drips')) return;
    // Color of the painting just above each drip, so the drip keeps the painting's paint.
    let colorAt = () => 'var(--accent)';
    try {
      ctx.clearRect(0, 0, 100, 100);
      const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(100 / iw, 100 / ih);  // same crop as object-fit: cover
      ctx.drawImage(img, (100 - iw * s) / 2, (100 - ih * s) / 2, iw * s, ih * s);
      colorAt = (x, y) => {
        const d = ctx.getImageData(Math.min(99, Math.max(0, x - 2)), Math.min(96, Math.max(0, y + 1)), 4, 4).data;
        let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        return `rgb(${Math.round(r / 16)},${Math.round(g / 16)},${Math.round(b / 16)})`;  // average of 16 pixels
      };
    } catch (e) { /* keep orange */ }
    const wrap = document.createElement('span'); wrap.className = 'paint-drips'; wrap.setAttribute('aria-hidden', 'true');
    DRIPS.forEach(([x, y, w, len], n) => {
      const drip = document.createElement('span'); drip.className = 'paint-drip';
      drip.style.cssText = `left:${x}%;top:${y - 9}%;width:${w}%;--len:${len + 9}%;--paint:${colorAt(x, y)};--x:${x};--top:${y - 9};--len-n:${len + 9};transition-delay:${n * 55}ms`;
      drip.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      wrap.append(drip);
    });
    box.append(wrap);
    const size = () => {  // the painting's texture lines up with the palette above it
      const W = box.clientWidth, H = box.clientHeight;
      wrap.querySelectorAll('.paint-drip').forEach((d) => {
        // The drip is the painting below where it leaves, stretched downward: the paint looks smeared as it runs.
        const x = parseFloat(d.style.getPropertyValue('--x'));
        const top = parseFloat(d.style.getPropertyValue('--top')), len = parseFloat(d.style.getPropertyValue('--len-n'));
        const k = Math.max(1, len / (100 - top));
        d.style.backgroundSize = `${W}px ${H * k}px`;
        d.style.backgroundPosition = `${-(x / 100) * W + d.offsetWidth / 2}px ${-(top / 100) * H * k}px`;
      });
    };
    size(); window.addEventListener('resize', size);
  };

  palettes.forEach((link) => {
    const img = link.querySelector('img');
    if (img && img.complete && img.naturalWidth) build(link); else if (img) img.addEventListener('load', () => build(link), { once: true });
    // A tap or click lets the paint run for a moment, then opens the page.
    link.addEventListener('click', (e) => {
      if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || link.dataset.go === '1') { delete link.dataset.go; return; }
      e.preventDefault();
      link.classList.add('is-painting');
      setTimeout(() => { link.dataset.go = '1'; link.click(); }, 550);
      setTimeout(() => link.classList.remove('is-painting'), 1600);
    });
  });
}
