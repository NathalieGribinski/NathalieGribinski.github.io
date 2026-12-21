document.documentElement.classList.remove('no-js');

// Mobile menu toggle.
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
    document.documentElement.classList.toggle('menu-open', !open);
  });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => {
    if (m.matches) { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); document.documentElement.classList.remove('menu-open'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
      document.documentElement.classList.remove('menu-open');
      toggle.focus();
    }
  });
}

// Where messages go. Paste the form service address here once (for example
// https://formspree.io/f/abcdwxyz) and every form on the site delivers straight
// to Nathalie's inbox. Left empty, sending opens the visitor's email app instead.
const FORM_ENDPOINT = 'https://formspree.io/f/mgakgkbz';
const INQUIRY_EMAIL = 'ngribinski@gmail.com';
const sendMessage = async (data, subject, body) => {
  if (FORM_ENDPOINT) {
    data.append('_subject', subject);
    const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } }).catch(() => null);
    if (res && res.ok) return true;
  }
  location.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return false;
};

// Inquiry buttons: <a class="inquire" data-title="Flying Souls">Inquire about this piece</a>
// Open a short form with the painting already filled in (the link stays a plain email as a fallback).
const inquiryBox = document.createElement('dialog');
inquiryBox.className = 'inquiry';
inquiryBox.setAttribute('aria-labelledby', 'inquiry-heading');
inquiryBox.innerHTML = `
  <button class="inquiry-close" type="button" aria-label="Close">×</button>
  <div class="inquiry-art"><img alt=""><div><p class="inquiry-kicker">Inquiry</p><h2 id="inquiry-heading"></h2></div></div>
  <form class="contact-form inquiry-form" novalidate>
    <input type="hidden" name="painting">
    <input type="hidden" name="page">
    <label>Your name <span class="req">(required)</span><input type="text" name="name" autocomplete="name" required></label>
    <label>Email<input type="email" name="email" autocomplete="email"></label>
    <label>Phone<input type="tel" name="phone" autocomplete="tel"></label>
    <label>Message<textarea name="message" rows="5"></textarea></label>
    <p class="form-error" role="alert" hidden>Please enter your name, and check your email address if you added one.</p>
    <p class="form-note">No email app needed: your message comes straight to me when you press Send. Please add your email or phone number so I can reply.</p>
    <button class="button" type="submit">Send inquiry</button>
    <p class="form-success" role="status" hidden>Thank you! Nathalie will get back to you soon.</p>
  </form>`;
document.body.append(inquiryBox);
const inquiryForm = inquiryBox.querySelector('form');
inquiryBox.querySelector('.inquiry-close').addEventListener('click', () => inquiryBox.close());
inquiryBox.addEventListener('click', (e) => { if (e.target === inquiryBox) inquiryBox.close(); });
document.addEventListener('click', (e) => {
  const link = e.target.closest('.inquire[data-title]');
  if (!link || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const title = link.dataset.title;
  const pic = link.closest('figure')?.querySelector('img') || document.querySelector('.lightbox[open] .lightbox-stage img');
  const art = inquiryBox.querySelector('.inquiry-art img');
  art.hidden = !pic; if (pic) art.src = pic.currentSrc || pic.src;
  inquiryBox.querySelector('h2').textContent = title;
  inquiryForm.reset();
  inquiryForm.querySelector('.form-error').hidden = true;
  inquiryForm.querySelector('.form-success').hidden = true;
  inquiryForm.querySelector('button[type=submit]').hidden = false;
  inquiryForm.painting.value = title;
  inquiryForm.page.value = location.href;
  inquiryForm.message.value = `Hello Nathalie,\n\nI'm interested in "${title}". Could you tell me more about its availability and price?\n\nThank you`;
  inquiryBox.showModal();
  window.countEvent?.('inquiry_open', { painting: title });
  inquiryForm.name.focus();
});
inquiryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = inquiryForm.querySelector('.form-error');
  if (!inquiryForm.checkValidity()) { err.hidden = false; inquiryForm.querySelector(':invalid')?.focus(); return; }
  err.hidden = true;
  const data = new FormData(inquiryForm);
  const subject = `Inquiry: "${data.get('painting')}"`;
  const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('email')}\n${data.get('phone')}\n${data.get('page')}`;
  if (await sendMessage(data, subject, body)) {
    inquiryForm.querySelector('.form-success').hidden = false;
    inquiryForm.querySelector('button[type=submit]').hidden = true;
    window.countEvent?.('generate_lead', { painting: data.get('painting') });
  }
});
document.querySelectorAll('.inquire[data-title]').forEach((link) => {
  link.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(`Inquiry: "${link.dataset.title}"`)}`;
});

// Contact page form: sent the same way as inquiries (see FORM_ENDPOINT above).
const contactForm = document.querySelector('.contact-form:not(.inquiry-form)');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = contactForm.querySelector('.form-error');
    const ok = contactForm.querySelector('.form-success');
    if (!contactForm.checkValidity()) { err.hidden = false; contactForm.querySelector(':invalid')?.focus(); return; }
    err.hidden = true;
    const data = new FormData(contactForm);
    const name = `${data.get('first_name')} ${data.get('last_name')}`.trim();
    const subject = `Message from ${name} (nathaliegribinski.art)`;
    const body = `${data.get('message')}\n\n${name}\n${data.get('email')}\n${data.get('phone')}`;
    if (await sendMessage(data, subject, body)) { contactForm.reset(); ok.hidden = false; window.countEvent?.('generate_lead', { painting: 'Contact page' }); }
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
    thumbs.scrollLeft = 0;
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
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
      thumbs.append(b);
    });
  };
// Second zoom: click (or tap) the enlarged painting to see the whole picture
// filling the entire screen; click it again, or the ×, or Escape to go back
// to the painting with its title and details.
const full = document.createElement('div');
full.className = 'lightbox-full';
full.hidden = true;
full.innerHTML = '<p class="full-title"></p><img alt=""><button class="lightbox-close" type="button" aria-label="Back to the painting details">×</button>' +
  '<button class="full-prev" type="button" aria-label="Previous painting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
  '<button class="full-next" type="button" aria-label="Next painting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
box.append(full);
const fullImg = full.querySelector('img');

bigImg.tabIndex = 0;
bigImg.setAttribute('role', 'button');
bigImg.setAttribute('aria-label', 'See the whole picture full screen');
const setZoom = (on) => {
  if (on) {
    fullImg.src = bigImg.src; fullImg.alt = bigImg.alt;
    full.querySelector('.full-title').textContent = caption.querySelector('.lightbox-title')?.textContent || '';
  }
  full.hidden = !on;
  if (on) full.querySelector('button').focus();
  else if (box.open) bigImg.focus({ preventScroll: true });
};
const resetZoom = () => { full.hidden = true; };
bigImg.addEventListener('click', (e) => { e.stopPropagation(); setZoom(true); });
bigImg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoom(true); } });
full.addEventListener('click', (e) => { e.stopPropagation(); setZoom(false); });
box.addEventListener('cancel', (e) => { if (!full.hidden) { e.preventDefault(); setZoom(false); } });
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
    if (e.key === 'ArrowRight') { e.preventDefault(); step(showNext); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(showPrev); }
  });
  // In the full-screen view, the small arrows go straight to the next picture, still full screen.
  const step = (go) => { const keep = !full.hidden; go(); if (keep) setZoom(true); };
  full.querySelector('.full-next').addEventListener('click', (e) => { e.stopPropagation(); step(showNext); });
  full.querySelector('.full-prev').addEventListener('click', (e) => { e.stopPropagation(); step(showPrev); });
  // On phones the orange arrows sit on either side of the painting's title.
  const phone = window.matchMedia('(max-width: 900px)');
  const arrows = [box.querySelector('.lightbox-prev'), box.querySelector('.lightbox-next')];
  const placeArrows = () => {
    const title = caption.querySelector('.lightbox-title');
    if (!phone.matches || !title || !box.open) { arrows.forEach((a) => { a.style.top = ''; }); return; }
    const y = title.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop + title.offsetHeight / 2;
    arrows.forEach((a) => { a.style.top = `${y}px`; });
  };
  const layout = () => placeArrows();
  bigImg.addEventListener('load', layout);
  window.addEventListener('resize', layout);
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
      const price = fig.querySelector('.artwork-price');
      if (price) { const p = document.createElement('p'); p.className = 'lightbox-price'; p.textContent = price.textContent; caption.append(p); }
      const sold = fig.querySelector('.artwork-sold');
      if (sold) caption.append(sold.cloneNode(true));
      const inquire = fig.querySelector('.inquire');
      if (inquire) caption.append(inquire.cloneNode(true));
      // Digital illustrations open on their own navy background.
      box.classList.toggle('lightbox--navy', !!img.closest('#carnival, #monsters'));
      if (!box.open) box.showModal();
      // For Google Analytics: which painting was opened, its series and price.
      const item = { item_id: title, item_name: title, item_category: (fig.querySelector('.artwork-series a') || document.querySelector('h1'))?.textContent.trim() || '' };
      const amount = price && Number(price.textContent.replace(/[^\d.]/g, ''));
      if (amount) item.price = amount;
      window.countEvent?.('view_item', { currency: 'USD', value: amount || 0, items: [item] });
      current = i;
      layout();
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

// Links to one painting (e.g. /paintings/paper/#the-dewy-daisy): keep that painting
// in view while the pictures above it finish loading and push the page down.
// With ?open= (e.g. /paintings/dots/?open=conversations, for links in a PDF)
// the painting also opens enlarged with its details.
(() => {
  const renamed = { starburth: 'starbirth', 'baby-bloom': 'baby-boom' };  // old links keep working after a title is corrected
  const asked = new URLSearchParams(location.search).get('open');
  const openId = renamed[asked] || asked;
  const id = openId || decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target || !target.classList.contains('artwork')) return;
  target.classList.add('is-found');
  if (openId) target.querySelector('img')?.click();
  const settle = () => target.scrollIntoView({ block: 'start', behavior: 'instant' });
  let moved = false;
  const stop = () => { moved = true; };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
  [0, 150, 400, 800, 1500, 2500].forEach((ms) => setTimeout(() => { if (!moved) settle(); }, ms));
  window.addEventListener('load', () => { if (!moved) settle(); });
})();

// Each gallery row is as tall as its tallest picture (see style.css, --row-h).
function fitGalleryRows() {
  document.querySelectorAll('.art-grid').forEach((grid) => {
    const figs = [...grid.children].filter((f) => f.matches('.artwork'));
    if (!figs.length) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 1;
    for (let k = 0; k < figs.length; k += cols) {
      const row = figs.slice(k, k + cols);
      const h = Math.max(...row.map((f) => {
        const r = parseFloat(f.querySelector('img')?.style.getPropertyValue('--r')) || 1;
        const w = f.clientWidth;
        return f.closest('#carnival, #monsters') || r <= 1 ? w : w / r;
      }));
      row.forEach((f) => f.style.setProperty('--row-h', h.toFixed(2) + 'px'));
    }
  });
  snapGalleryPictures();
}
// Put every gallery picture exactly on whole screen pixels, so all four sides of its thin
// white line always show (a line that falls between two pixels can vanish).
function snapGalleryPictures() {
  const dpr = window.devicePixelRatio || 1;
  const snap = (v) => Math.round(v * dpr) / dpr;
  const imgs = [...document.querySelectorAll('.art-grid .artwork > img')];
  imgs.forEach((img) => { img.style.width = ''; img.style.height = ''; img.style.transform = ''; });
  const sizes = imgs.map((img) => { const r = img.getBoundingClientRect(); return [snap(r.width), snap(r.height)]; });
  imgs.forEach((img, i) => { img.style.width = sizes[i][0] + 'px'; img.style.height = sizes[i][1] + 'px'; });
  const pos = imgs.map((img) => img.getBoundingClientRect());
  imgs.forEach((img, i) => {
    const r = pos[i];
    const dx = snap(r.left) - r.left, dy = snap(r.top) - r.top;
    if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) img.style.transform = `translate(${dx.toFixed(3)}px, ${dy.toFixed(3)}px)`;
  });
}
// The thin white line around each painting appears once the picture has loaded.
document.querySelectorAll('.art-grid .artwork > img').forEach((img) => {
  // Shape of the picture (from its width/height), so CSS can size it; near-squares become exact squares.
  const w = +img.getAttribute('width'), h = +img.getAttribute('height');
  let r = w && h ? w / h : 1;
  if (Math.abs(r - 1) < 0.04) r = 1;
  img.style.setProperty('--r', r.toFixed(4));
  const done = () => img.classList.add('is-loaded');
  if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });

});
fitGalleryRows();
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => fitGalleryRows());
  document.querySelectorAll('.art-grid').forEach((g) => ro.observe(g));
}


// Book preview video: silent loop; stays still for people who prefer less motion.
document.querySelectorAll('.book-video video').forEach((v) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => { if (still.matches) v.pause(); else v.play().catch(() => {}); };
  apply(); still.addEventListener('change', apply);
});

// Book preview: the "Sound on" button (or a tap on the video) turns the music on and off.
// Browsers only allow sound after a click, so the video starts silent.
document.querySelectorAll('.book-video').forEach((fig) => {
  const v = fig.querySelector('video'), b = fig.querySelector('.book-sound');
  if (!v || !b) return;
  const show = () => {
    b.setAttribute('aria-pressed', String(!v.muted));
    b.querySelector('.book-sound-icon').textContent = v.muted ? '🔇' : '🔊';
    b.querySelector('.book-sound-label').textContent = v.muted ? 'Sound on' : 'Sound off';
  };
  const toggle = (e) => {
    e.preventDefault();
    if (v.muted) {
      v.muted = false; v.defaultMuted = false; v.removeAttribute('muted'); v.volume = 1;
      v.play().catch(() => {});
    } else {
      // iPhone: mute, then restart playback silently from the same spot so the sound really stops.
      const t = v.currentTime;
      v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
      v.pause(); v.currentTime = t; v.play().catch(() => {});
    }
    show();
  };
  b.addEventListener('click', toggle);
  v.addEventListener('click', toggle);
  v.addEventListener('volumechange', show);
});

// Paintings page: search a painting by name across all the series (list built by build.sh).
(() => {
  const input = document.getElementById('painting-search');
  if (!input) return;
  const list = document.getElementById('painting-search-results');
  const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, '');
  let data = null, sel = -1;
  const load = () => data || (data = fetch('/assets/search.json').then((r) => r.json()).catch(() => []));
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1; };
  const links = () => [...list.querySelectorAll('a')];
  const mark = () => links().forEach((a, i) => a.setAttribute('aria-selected', String(i === sel)));
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const show = async () => {
    const q = norm(input.value.trim());
    if (!q) { close(); return; }
    const all = await load();
    if (norm(input.value.trim()) !== q) return;
    const words = q.split(/\s+/);
    const hits = all.filter((p) => { const t = norm(p.t + ' ' + p.s); return words.every((w) => t.includes(w)); })
      .sort((a, b) => (norm(a.t).startsWith(q) ? 0 : 1) - (norm(b.t).startsWith(q) ? 0 : 1)).slice(0, 12);
    list.innerHTML = hits.length
      ? hits.map((p) => `<li><a role="option" href="${p.u}"><img src="${p.i}" alt="" loading="lazy"><span>${esc(p.t)}<span class="ps-series">${esc(p.s)}</span></span></a></li>`).join('')
      : '<li class="ps-none">No painting found</li>';
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); sel = -1;
  };
  input.addEventListener('focus', load);
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    const a = links();
    if (e.key === 'ArrowDown' && a.length) { e.preventDefault(); sel = (sel + 1) % a.length; mark(); a[sel].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp' && a.length) { e.preventDefault(); sel = (sel - 1 + a.length) % a.length; mark(); a[sel].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && a.length) { e.preventDefault(); location.href = a[Math.max(sel, 0)].href; }
    else if (e.key === 'Escape') { input.value = ''; close(); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.painting-search')) close(); });
})();

// Commissions page: click Zoé's photo or drawing to see it full screen; arrows go from one to the other.
(() => {
  const pics = [...document.querySelectorAll('.tourli-pair img')];
  if (!pics.length) return;
  const zoom = document.createElement('dialog');
  zoom.className = 'picture-zoom';
  zoom.setAttribute('aria-label', 'Enlarged picture');
  zoom.innerHTML = '<img alt=""><p class="picture-zoom-caption"></p>' +
    '<button class="lightbox-close" type="button" aria-label="Close">×</button>' +
    '<button class="full-prev" type="button" aria-label="Previous picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button class="full-next" type="button" aria-label="Next picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
  document.body.append(zoom);
  const big = zoom.querySelector('img'), cap = zoom.querySelector('.picture-zoom-caption');
  let at = 0;
  const show = (i) => {
    at = (i + pics.length) % pics.length;
    const p = pics[at];
    big.src = p.dataset.full || p.src; big.alt = p.alt;
    cap.textContent = p.closest('figure')?.querySelector('figcaption')?.textContent || '';
    if (!zoom.open) zoom.showModal();
  };
  pics.forEach((p, i) => {
    p.tabIndex = 0; p.setAttribute('role', 'button');
    p.addEventListener('click', () => show(i));
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); } });
  });
  zoom.querySelector('.full-prev').addEventListener('click', (e) => { e.stopPropagation(); show(at - 1); });
  zoom.querySelector('.full-next').addEventListener('click', (e) => { e.stopPropagation(); show(at + 1); });
  zoom.addEventListener('click', () => zoom.close());   // a click anywhere else closes it
  zoom.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
  });
})();
