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
  // Series introduction for a painting: its own section's text first (e.g. "Original
  // Tourlicoulis"), otherwise the introduction at the top of the page.
  const seriesIntro = (fig) => {
    const textOf = (root) => [...root.querySelectorAll('p')].filter((p) =>
      !p.closest('.art-grid, figure, .digital-series') && !p.querySelector('a.button') &&
      !p.classList.contains('eyebrow') && !p.classList.contains('series-dates') && p.textContent.trim().length > 30);
    const section = fig.closest('section');
    let paras = section ? textOf(section) : [];
    let name = section?.querySelector('h2')?.textContent;
    if (!paras.length) {
      const intro = document.querySelector('main .page-title');
      paras = intro ? textOf(intro) : [];
      if (!paras.length) {
        const first = document.querySelector('main .content-section');
        paras = first ? textOf(first) : [];
      }
      name = document.querySelector('main h1')?.textContent;
    }
    if (!paras.length) return null;
    const wrap = document.createElement('div');
    wrap.className = 'lightbox-description lightbox-series';
    const h = document.createElement('p');
    h.className = 'lightbox-series-name';
    h.textContent = name ? `About ${name.trim()}` : 'About the series';
    wrap.append(h);
    paras.forEach((p) => { const c = document.createElement('p'); c.innerHTML = p.innerHTML; wrap.append(c); });
    return wrap;
  };

  artImages.forEach((img) => {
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
      } else {
        // No description of its own: show the introduction of the series it belongs to.
        const series = seriesIntro(fig);
        if (series) caption.append(series);
      }
      const sold = fig.querySelector('.artwork-sold');
      if (sold) caption.append(sold.cloneNode(true));
      const inquire = fig.querySelector('.inquire');
      if (inquire) caption.append(inquire.cloneNode(true));
      // Digital illustrations open on their own navy background.
      box.classList.toggle('lightbox--navy', !!img.closest('#carnival, #monsters'));
      box.showModal();
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}
