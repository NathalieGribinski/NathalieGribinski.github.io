// Google Analytics: counts visits, paintings opened and inquiries.
// Visitors who appear to be in Europe are asked first; nothing is sent to Google unless they accept.
(() => {
  const ID = 'G-1M7PNSXRRN';
  const LIVE = /(^|\.)nathaliegribinski\.art$/.test(location.hostname);  // test copies are never counted
  const KEY = 'visit-choice';  // 'yes' or 'no', remembered on the visitor's own device
  const params = new URLSearchParams(location.search);
  const read = (store, k) => { try { return store.getItem(k); } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private browsing */ } };

  // Europe, guessed from the device's time zone (includes the islands and French overseas departments).
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
  const europe = !zone || /^Europe\/|^Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe|Faeroe)$|^Asia\/(Nicosia|Famagusta)$|^America\/(Martinique|Guadeloupe|Cayenne|Marigot|St_Barthelemy)$|^Indian\/(Reunion|Mayotte)$|^Arctic\/Longyearbyen$/.test(zone)
    || (!LIVE && params.has('europe'));

  let on = false;
  function gtag() { window.dataLayer.push(arguments); }
  const start = () => {
    window[`ga-disable-${ID}`] = false;
    if (on) return;
    on = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    // Old addresses forward here: keep where the visitor really came from.
    const from = read(sessionStorage, 'came-from');
    try { sessionStorage.removeItem('came-from'); } catch (e) { /* ignore */ }
    gtag('config', ID, from ? { page_referrer: from } : {});
    if (!LIVE) return;
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.append(s);
  };
  const stop = () => {
    window[`ga-disable-${ID}`] = true;
    on = false;
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      ['', '; domain=.nathaliegribinski.art', `; domain=${location.hostname}`].forEach((d) => { document.cookie = `${n}=; path=/; max-age=0${d}`; });
    });
  };

  // main.js calls this when a painting is opened or an inquiry is made.
  window.countEvent = (name, details) => { if (on) gtag('event', name, details); };

  const choice = read(localStorage, KEY);
  if (choice === 'yes' || (choice !== 'no' && !europe)) start();

  let ask = null;
  const choose = (yes) => {
    save(yes ? 'yes' : 'no');
    if (yes) start(); else stop();
    if (ask) { ask.remove(); ask = null; }
    showState();
  };
  if (!choice && europe) {
    ask = document.createElement('section');
    ask.className = 'visit-ask';
    ask.setAttribute('aria-label', 'Cookies');
    ask.innerHTML = '<p>May I count your visit? Cookies from Google Analytics show me which paintings people enjoy. <a href="/privacy/">Privacy</a></p>' +
      '<div><button type="button" data-visits="no">Decline</button><button type="button" data-visits="yes">Accept</button></div>';
    document.body.append(ask);
  }

  // The same two buttons are on the Privacy page, to change one's mind at any time.
  function showState() {
    const el = document.getElementById('visit-state');
    if (!el) return;
    const c = read(localStorage, KEY);
    el.textContent = on ? 'Your visits are being counted.' : c === 'no' ? 'Your visits are not being counted.' : 'You have not chosen yet, so your visits are not being counted.';
  }
  showState();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-visits]');
    if (b) choose(b.dataset.visits === 'yes');
  });
})();
