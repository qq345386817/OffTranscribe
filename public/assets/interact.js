(() => {
  'use strict';
  const root = document.documentElement;
  const select = (query, scope = document) => scope.querySelector(query);
  const all = (query, scope = document) => [...scope.querySelectorAll(query)];
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 960px)');
  const clamp = value => Math.max(0, Math.min(1, value));

  function initHeaderAndBackToTop() {
    const header = select('.site-header');
    const back = select('[data-back-top]');
    const ring = select('[data-progress]', back);
    back.addEventListener('click', event => {
      event.preventDefault();
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      select('.site-header .brand').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: quiet.matches ? 'instant' : 'smooth' });
    });
    return () => {
      header.toggleAttribute('data-scrolled', scrollY > 24);
      back.toggleAttribute('data-shown', scrollY > innerHeight * 1.2);
      const range = root.scrollHeight - innerHeight;
      ring.style.strokeDashoffset = range > 0 ? 1 - clamp(scrollY / range) : 1;
    };
  }

  function initDuoStage(duo) {
    const second = select('.sf-try', duo);
    second.addEventListener('focusin', () => { duo.dataset.demoUsed = String(scrollY); duo.dataset.stage = 'search'; });
    return () => {
      const bounds = duo.getBoundingClientRect();
      const off = bounds.bottom <= 0 || bounds.top >= innerHeight;
      duo.toggleAttribute('data-gone', off);
      const sticky = wide.matches && !quiet.matches;
      duo.toggleAttribute('data-sticky', sticky);
      if (!sticky) return duo.removeAttribute('data-ready');
      if (!duo.hasAttribute('data-ready')) requestAnimationFrame(() => requestAnimationFrame(() => duo.hasAttribute('data-sticky') && duo.setAttribute('data-ready', '')));
      if (off) return;
      const p = clamp(-bounds.top / Math.max(1, second.offsetTop + second.offsetHeight * 0.3));
      duo.style.setProperty('--duo-p', p.toFixed(3));
      const lock = Number(duo.dataset.demoUsed);
      const focused = second.contains(document.activeElement);
      if (p > 0.45 || (focused && p > 0.12)) { duo.dataset.stage = 'search'; if (p > 0.45) delete duo.dataset.demoUsed; }
      else if (!Number.isFinite(lock) || Math.abs(lock - scrollY) > 120) { delete duo.dataset.demoUsed; duo.dataset.stage = 'record'; }
    };
  }

  function initQuoteSimulator(duo) {
    const screen = select('[data-search-scene]', duo);
    const player = select('.demo-player', screen);
    const play = select('[data-play]', player);
    const time = select('.player-time', player);
    const buttons = all('[data-quote]', duo);
    const modes = all('[data-copy]', duo);
    const examples = all('[data-example]', screen).map(item => ({ item, versions: all('[data-version]', item) }));
    let chosen = 0, corrected = 0, timer;
    function playback(on) {
      clearTimeout(timer);
      player.toggleAttribute('data-playing', on);
      play.setAttribute('aria-pressed', String(on));
      play.setAttribute('aria-label', on ? play.dataset.labelPause : play.dataset.labelPlay);
      if (on) timer = setTimeout(() => playback(false), 3400);
    }
    function render() {
      examples.forEach(({ item, versions }, i) => {
        item.hidden = chosen !== i;
        versions.forEach((v, m) => { v.hidden = corrected !== m; });
      });
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(chosen === i)));
      modes.forEach((b, i) => b.setAttribute('aria-pressed', String(corrected === i)));
      time.textContent = select('.match-time', examples[chosen].item).textContent;
    }
    function show() { duo.dataset.demoUsed = String(scrollY); duo.dataset.stage = 'search'; render(); }
    buttons.forEach((b, i) => b.addEventListener('click', () => { chosen = i; playback(false); show(); }));
    modes.forEach((b, i) => b.addEventListener('click', () => { corrected = i; show(); }));
    play.addEventListener('click', () => playback(!player.hasAttribute('data-playing')));
    render();
  }

  function initDeviceTabs() {
    const group = select('[data-device-showcase]');
    if (!group) return;
    const list = select('.device-tabs', group);
    const tabs = all('[data-tab]', list);
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    function activate(i, focus) {
      tabs.forEach((tab, k) => {
        tab.setAttribute('aria-selected', String(k === i));
        tab.tabIndex = k === i ? 0 : -1;
        panels[k].hidden = k !== i;
      });
      if (focus) tabs[i].focus();
    }
    list.setAttribute('role', 'tablist');
    tabs.forEach((tab, i) => {
      tab.setAttribute('role', 'tab');
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      panels[i].tabIndex = 0;
      tab.addEventListener('click', () => activate(i, false));
      tab.addEventListener('keydown', e => {
        const rtl = root.dir === 'rtl', n = tabs.length;
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowLeft' ? (i + (rtl ? 1 : n - 1)) % n : e.key === 'ArrowRight' ? (i + (rtl ? n - 1 : 1)) % n : -1;
        if (next < 0) return;
        e.preventDefault();
        activate(next, true);
      });
    });
    activate(0, false);
  }

  function initRevealObserver() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute('data-visible', '');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    all('[data-reveal]').forEach(element => observer.observe(element));
    const sceneObserver = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute('data-offscreen', !isIntersecting);
    });
    all('.sf-scene').forEach(scene => sceneObserver.observe(scene));
    root.setAttribute('data-reveal-ready', '');
  }

  function initMenusAndPolicySpy() {
    const menu = select('.language-menu');
    document.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      select('summary', menu).focus();
    });
    const items = all('.policy-index a').map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }));
    return () => {
      if (!items.length) return;
      let active = items[0].link;
      const cutoff = Math.max(180, innerHeight * 0.28);
      for (const item of items) {
        if (item.section.getBoundingClientRect().top > cutoff) break;
        active = item.link;
      }
      if (scrollY + innerHeight >= root.scrollHeight - 2) active = items.at(-1).link;
      for (const { link } of items) {
        if (link === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
  }

  const header = initHeaderAndBackToTop();
  const duo = select('[data-duo]');
  const stage = duo && initDuoStage(duo);
  if (duo) initQuoteSimulator(duo);
  initDeviceTabs();
  initRevealObserver();
  const policy = initMenusAndPolicySpy();
  let queued = false;
  function update() {
    queued = false;
    header();
    stage?.();
    policy();
  }
  function schedule() {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  quiet.addEventListener('change', schedule);
  root.dataset.js = '1';
  update();
})();
