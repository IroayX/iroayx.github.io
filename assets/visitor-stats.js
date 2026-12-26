/* Pixel Campus: do not request Google's tag until the reader opts in. */
(() => {
  'use strict';
  const id = document.currentScript.dataset.measurement;
  const footer = document.querySelector('main footer');
  const page = document.querySelector('main > [data-page]')?.dataset.page;
  if (!footer || !page || !/^G-[A-Z0-9]{6,16}$/.test(id) ||
      location.origin !== 'https://iroayx.github.io' || document.getElementById('stats-settings')) return;

  const key = 'pixel-campus:analytics:v1';
  const disable = 'ga-disable-' + id;
  const read = () => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const settings = document.createElement('button');
  settings.id = 'stats-settings';
  settings.type = 'button';
  settings.setAttribute('aria-controls', 'stats-choice');
  footer.insertBefore(settings, footer.lastElementChild);
  const box = document.createElement('aside');
  box.id = 'stats-choice';
  box.setAttribute('aria-label', 'Optional analytics');
  box.innerHTML = '<p>Allow Google Analytics cookies for site usage? <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">Privacy</a></p>' +
    '<div><button type="button" id="stats-no">Decline</button><button type="button" id="stats-yes">Allow</button></div>';
  document.body.append(box);
  const no = box.querySelector('#stats-no');
  const yes = box.querySelector('#stats-yes');
  function show(open) {
    box.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
  }
  settings.addEventListener('click', () => {
    show(true);
    no.focus({preventScroll:true});
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { show(false); settings.focus({preventScroll:true}); }
  });

  const canonical = document.querySelector('link[rel=canonical]').href;
  let source = '';
  try {
    const url = new URL(document.referrer);
    if (/^https?:$/.test(url.protocol)) source = url.origin + '/';
  } catch { /* direct traffic */ }
  let started = false, enabled = false, usedLab = false;
  function gtag() { window.dataLayer.push(arguments); }
  function track(name, extra = {}) {
    if (!enabled || window[disable]) return;
    gtag('event', name, {send_to:id, page_location:canonical, page_referrer:source,
      campus_page:page, ...extra});
  }
  function start() {
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied',
      ad_personalization:'denied', analytics_storage:'granted'});
    const config = {
      send_page_view:false, page_location:canonical, page_referrer:source,
      cookie_prefix:'campus', cookie_domain:'none', cookie_flags:'SameSite=Lax;Secure',
      cookie_expires:7776000, allow_google_signals:false, allow_ad_personalization_signals:false
    };
    gtag('set', config);
    gtag('js', new Date());
    gtag('config', id, {...config});
    track('page_view');
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function apply(choice) {
    enabled = choice === 'yes';
    window[disable] = !enabled;
    if (enabled) start();
    else {
      for (const pair of document.cookie.split(';')) {
        const name = pair.split('=')[0].trim();
        if (/^campus_+ga(?:_[a-zA-Z0-9]+)?$/.test(name))
          document.cookie = name+'=; Max-Age=0; Path=/; SameSite=Lax; Secure';
      }
    }
    settings.textContent = 'Cookie preferences';
    show(!enabled && choice !== 'no' && !navigator.globalPrivacyControl);
  }
  function choose(value) {
    try { localStorage.setItem(key, value); } catch { /* current page only */ }
    apply(value);
  }
  no.addEventListener('click', () => choose('no'));
  yes.addEventListener('click', () => choose('yes'));
  window.addEventListener('storage', e => { if (e.key === null || e.key === key) apply(read()); });
  window.addEventListener('pageshow', e => { if (e.persisted) apply(read()); });
  apply(read());

  function lab() {
    if (!enabled || usedLab) return;
    usedLab = true;
    track('lab_interaction');
  }
  document.addEventListener('input', e => { if (e.target.id === 'lab-delay') lab(); });
  function use(e) {
    if (!enabled || (e.type === 'auxclick' && e.button !== 1)) return;
    const target = e.target.closest('a,button');
    if (!target) return;
    if (target.matches('#lab-play,#lab-alternate,.lane[data-sample]')) return lab();
    const record = target.closest('[data-publication-id],.publications article');
    const paper = target.dataset.paperKey || record?.dataset.publicationId || record?.querySelector('[data-cite]')?.dataset.cite;
    if (target.matches('button[data-cite]')) return track('bibtex_open', {paper_id:target.dataset.cite});
    if (!target.matches('a[href]') || target.closest('.authors')) return;
    const url = new URL(target.href);
    if (!['doi.org','openreview.net','ieeexplore.ieee.org'].includes(url.hostname)) return;
    const ref = paper || (url.hostname === 'openreview.net' ? url.searchParams.get('id') : url.pathname.slice(1));
    if (ref && /^[\w./():-]{1,100}$/.test(ref)) track('paper_click', {paper_id:ref});
  }
  document.addEventListener('click', use, true);
  document.addEventListener('auxclick', use, true);
})();
