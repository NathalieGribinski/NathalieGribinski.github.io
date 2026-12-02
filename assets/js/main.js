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
    '<div class="lightbox-inner"><img alt=""><div class="lightbox-thumbs"></div><div class="lightbox-caption"></div></div>';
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
        bigImg.src = src;
        thumbs.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current'));
        b.setAttribute('aria-current', 'true');
      });
      thumbs.append(b);
    });
  };
  box.querySelector('.lightbox-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox-inner')) box.close(); });
  artImages.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    const open = () => {
      const fig = img.closest('figure');
      bigImg.src = img.src;
      bigImg.alt = img.alt;
      const title = fig.querySelector('.artwork-title')?.textContent || '';
      showThumbs(img, title);
      const meta = [...fig.querySelectorAll('.artwork-meta')].map((m) => m.textContent).join(' · ');
      caption.innerHTML = '';
      const t = document.createElement('strong'); t.textContent = title; caption.append(t);
      if (meta) { caption.append(document.createElement('br'), meta); }
      const inquire = fig.querySelector('.inquire');
      if (inquire) { caption.append(document.createElement('br'), inquire.cloneNode(true)); }
      // Digital illustrations open on their own navy background.
      box.classList.toggle('lightbox--navy', !!img.closest('#carnival, #monsters'));
      box.showModal();
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}
