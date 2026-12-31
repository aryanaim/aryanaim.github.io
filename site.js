// Shared by every page: dark mode, back links, copy buttons, Lenis scrolling and the custom cursor.
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const header = $('header');

  /* light and dark; the choice is stored, and applied before paint by the script in <head> */
  const tone = document.createElement('button');
  tone.type = 'button'; tone.className = 'tone';
  tone.innerHTML = '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.8 8.8 0 0 1 9.8 3.5a8.8 8.8 0 1 0 10.7 10.7Z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/></svg>';
  $('nav', header).after(tone);
  // the favicon follows; both are kept in memory, so the switch never waits for a download
  const icon = $('link[rel=icon]'), icons = { light: icon.href, dark: new URL('/favicon-dark.ico', location).href };
  const setIcon = (t) => { const next = icons[t === 'dark' ? t : 'light']; if (icon.href !== next) icon.href = next; };
  for (const t in icons) fetch(icons[t]).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => {
    const file = new FileReader(); file.onload = () => { icons[t] = file.result; }; file.readAsDataURL(b);
  }).catch(() => { /* the address still works, only slower */ });
  const setTone = (t) => {
    if (t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
    tone.title = t === 'dark' ? 'Light mode' : 'Dark mode'; tone.setAttribute('aria-label', tone.title);
    setIcon(t);
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  };
  const saved = () => { try { return localStorage.getItem('tone'); } catch { return null; } };
  tone.addEventListener('click', (e) => {
    const t = root.dataset.theme ? 'light' : 'dark';
    try { localStorage.setItem('tone', t); } catch { /* storage blocked: the choice lasts for this page only */ }
    setIcon(t); // at once, not after the crossfade has been set up
    // crossfade for a click; instant from the keyboard (detail 0), with reduced motion, or without support
    if (e.detail && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => setTone(t));
    else setTone(t);
  });
  setTone(saved());
  // a page kept in the back/forward cache, or open in another tab, follows the latest choice
  addEventListener('pageshow', (e) => { if (e.persisted) setTone(saved()); });
  addEventListener('storage', (e) => { if (e.key === 'tone') setTone(e.newValue); });

  // the menu wraps to two lines on phones, so the first screen and jumps use its real height
  new ResizeObserver(() => root.style.setProperty('--hh', header.offsetHeight + 'px')).observe(header);

  /* [data-back] returns to the previous page on this site, restoring the
     visitor's place; with no such page behind us the link's href is followed. */
  const otherPage = (url) => { try { const u = new URL(url); return u.origin === location.origin && u.pathname !== location.pathname; } catch { return false; } };
  $$('a[data-back]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.navigation && navigation.currentEntry) {
      const prev = navigation.entries().slice(0, navigation.currentEntry.index).reverse().find((x) => otherPage(x.url));
      if (prev) { e.preventDefault(); navigation.traverseTo(prev.key); }
    } else if (otherPage(document.referrer) && history.length > 1) { e.preventDefault(); history.back(); }
  }));

  // a heading scrolled out of view fades with its page instead of flying in from off screen (see "opening a work" in site.css)
  const h1 = $('.paper-hero h1');
  if (h1) for (const type of ['pageswap', 'pagereveal']) addEventListener(type, () => h1.classList.toggle('away', h1.getBoundingClientRect().bottom < header.offsetHeight));

  /* copy buttons: the email address (hidden unless copying can work) and BibTeX */
  const status = $('#copy-status');
  $$('.copy-email, .copy-bib').forEach((btn) => {
    if (!navigator.clipboard || !window.isSecureContext) return;
    btn.hidden = false;
    const idle = $('.label-idle', btn), done = $('.label-done', btn);
    let reset;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy || $('.bibtex', btn.closest('.paper-section')).textContent); }
      catch { if (status) status.textContent = 'Copying failed; select the address instead'; return; }
      btn.classList.add('is-copied'); idle.setAttribute('aria-hidden', 'true'); done.removeAttribute('aria-hidden');
      if (status) status.textContent = 'Email address copied';
      clearTimeout(reset);
      reset = setTimeout(() => { btn.classList.remove('is-copied'); done.setAttribute('aria-hidden', 'true'); idle.removeAttribute('aria-hidden'); if (status) status.textContent = ''; }, 2000);
    });
  });

  // a hello for whoever opens DevTools
  console.log(String.raw`%c /\_/\
( o.o )   poking around? respect.
 > ^ <    found a bug? mail aryanmondal@umass.edu
          PGP key: ${new URL('publickey.asc', $('link[rel=stylesheet]').href).href}`, 'font: 12px/1.5 monospace');

  addEventListener('touchstart', () => {}, { passive: true }); // iPhones show :active only on a page that listens for touches

  /* Without hardware acceleration every animated frame is painted on the CPU,
     so smooth scrolling and the cursor are left to the browser. */
  if (window.__NO_GPU !== false) return; // set by gpu.js; if that failed to load, nothing moves either
  root.classList.add('gpu');

  let lenis = null;
  if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ duration: .85, easing: (t) => (t === 1 ? 1 : 1 - 2 ** (-12 * t)), syncTouch: false, wheelMultiplier: .85 });
    // middle-click autoscroll fights Lenis, so it pauses until that ends
    let mid = false;
    const off = () => { if (mid) { mid = false; lenis.start(); } };
    addEventListener('mousedown', (e) => { if (e.button === 1 && !mid) { mid = true; lenis.stop(); } else off(); });
    addEventListener('keydown', off); addEventListener('blur', off); addEventListener('wheel', off, { passive: true });
    $$('a[href^="#"]:not(.skip-link)').forEach((a) => a.addEventListener('click', (e) => {
      const h = a.getAttribute('href'), s = $(h);
      if (!s || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); history.pushState(null, '', h);
      s.tabIndex = -1; s.focus({ preventScroll: true }); // keyboard focus follows the jump
      // from the real position: Lenis's own lags behind native scrolling (scrollbar, focus) and would miss
      lenis.scrollTo(h === '#top' ? 0 : s.getBoundingClientRect().top + scrollY - header.offsetHeight, { duration: 1.5, easing: (t) => t * t * (3 - 2 * t) }); // --ease in site.css
    }));
  }

  /* magnetic buttons: they lean a few px towards the mouse, the label a little further; site.css lets go when it leaves */
  const lively = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
  root.classList.toggle('lively', lively);
  if (lively) $$('.cta, .copy-email, .scroll-hint').forEach((a) => {
    const label = document.createElement('span'); label.className = 'pull';
    label.append(...a.childNodes); a.append(label);
    a.addEventListener('pointermove', (e) => {
      // offsetLeft/Top ignore the pull, so the button never chases itself
      const x = (e.pageX - a.offsetLeft) / a.offsetWidth - .5, y = (e.pageY - a.offsetTop) / a.offsetHeight - .5;
      a.style.translate = `${x * 16}px ${y * 12}px`; label.style.translate = `${x * 8}px ${y * 6}px`;
    });
  });

  /* the hero's last words follow the link you point at or tab to (its data-build) */
  const swap = lively && $('.hero .swap');
  if (swap) {
    const rest = swap.textContent;
    let shown = rest, soon;
    const sync = (roll) => {
      const now = $('.hero .lead a:is(:hover, :focus-visible)')?.dataset.build || rest;
      if (now === shown) return;
      swap.textContent = now;
      if (roll) {
        const box = document.createElement('span'), word = document.createElement('i');
        box.className = 'roll'; box.dataset.was = shown; box.style.setProperty('--up', now === rest ? -1 : 1);
        word.textContent = now; box.append(word); swap.replaceChildren(box);
      }
      shown = now;
    };
    // the short wait lets the mouse cross a link on its way elsewhere; the keyboard changes the words without the roll
    for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) $('.hero .lead').addEventListener(type, () => { clearTimeout(soon); soon = setTimeout(sync, 80, type.startsWith('pointer')); });
    addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  }

  /* the contact heading: letters near the mouse lift, then settle back; site.css smooths the change */
  const say = lively && $('.say');
  if (say) document.fonts.ready.then(() => {
    const size = parseFloat(getComputedStyle(say).fontSize), lefts = [], range = document.createRange();
    const all = document.createElement('span'); all.setAttribute('aria-hidden', 'true');
    for (const n of say.childNodes) {
      if (n.nodeType !== Node.TEXT_NODE) { all.append(n.cloneNode()); continue; }
      const from = n.data.search(/\S/);
      [...n.data.trim()].forEach((c, i) => {
        range.setStart(n, from + i); range.setEnd(n, from + i + 1); lefts.push(range.getBoundingClientRect().left);
        all.append(Object.assign(document.createElement('span'), { textContent: c }));
      });
    }
    say.setAttribute('aria-label', say.textContent.trim().replace(/\s+/g, ' ')); // read as a sentence, not letter by letter
    say.replaceChildren(all);
    // letters on their own lose the font's kerning, so each gets back the gap it had
    const letters = $$('span span', say); let drift = 0;
    letters.map((l) => l.getBoundingClientRect().left).forEach((x, i) => {
      const d = lefts[i] - x, first = letters[i].previousSibling?.nodeName !== 'SPAN';
      letters[i].style.marginLeft = `${(d - (first ? 0 : drift)) / size}em`; drift = d;
    });
    let at = null; // each letter's middle, measured while all are at rest, or they would run from the mouse
    addEventListener('resize', () => { at = null; });
    say.addEventListener('pointermove', (e) => {
      at ||= letters.map((l) => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY]; });
      const reach = 1.3 * parseFloat(getComputedStyle(say).fontSize);
      letters.forEach((l, i) => {
        const near = Math.max(0, 1 - Math.hypot(e.pageX - at[i][0], e.pageY - at[i][1]) / reach);
        l.style.translate = `0 ${-.09 * near * near * (3 - 2 * near)}em`;
      });
    });
    say.addEventListener('pointerleave', () => letters.forEach((l) => { l.style.translate = ''; }));
  });

  let cursor = null, x = 0, y = 0, tx = 0, ty = 0, last = 0;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cursor = document.createElement('div'); cursor.className = 'cursor'; cursor.setAttribute('aria-hidden', 'true');
    document.body.append(cursor);
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!cursor.style.opacity) { x = tx; y = ty; cursor.style.opacity = 1; document.body.classList.add('custom-cursor'); }
    }, { passive: true });
    const over = (el) => {
      const a = el?.closest?.('a, button, summary');
      cursor.classList.toggle('hover', !!a); cursor.classList.toggle('view', !!a?.closest('.works'));
    };
    addEventListener('pointerover', (e) => over(e.target));
    // scrolling moves the page under a mouse that is still, and the browser may not report it until the mouse moves
    addEventListener('scroll', () => { if (cursor.style.opacity) over(document.elementFromPoint(tx, ty)); }, { passive: true });
  }
  if (lenis || cursor) requestAnimationFrame(function frame(t) {
    lenis?.raf(t);
    if (cursor && (x !== tx || y !== ty)) {
      // a rate per second, so it feels the same at 60 and 144Hz; snaps for the last 1/100px
      const k = 1 - Math.exp(-18 * Math.min((t - last) / 1000, .05));
      x = Math.abs(tx - x) < .01 ? tx : x + (tx - x) * k; y = Math.abs(ty - y) < .01 ? ty : y + (ty - y) * k;
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
    last = t;
    requestAnimationFrame(frame);
  });
})();
