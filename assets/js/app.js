/* FalGir (c) 2026 FalGir contributors. AGPL-3.0-only with section 7(b) attribution. See LICENSE, NOTICE and LICENSE-MIT. */
/*
 * FalGir 4 — Hafez divination.
 * Plain JavaScript, no build step. Sections:
 *   helpers · settings · data · sound · book · result view · audio · sharing · search · history · routing · start
 */
(() => {
  'use strict';

  /* ================================================================ helpers */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const fa = value => String(value).replace(/\d/g, d => PERSIAN_DIGITS[d]);
  const toLatinDigits = value => String(value).replace(/[۰-۹]/g, d => PERSIAN_DIGITS.indexOf(d)).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660);
  const clock = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    return fa(String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'));
  };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem('falgir:' + key); return v === null ? fallback : JSON.parse(v); } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem('falgir:' + key, JSON.stringify(value)); } catch (_) { /* private mode */ } },
  };

  let toastTimer = 0;
  const toast = message => {
    const box = $('#toast');
    clearTimeout(toastTimer);
    // An open modal dialog sits in the top layer and makes the page behind it inert,
    // so the message is shown (and announced) inside the dialog itself.
    const host = document.querySelector('dialog[open]') || document.body;
    if (box.parentElement !== host) host.append(box);
    box.textContent = message;
    box.classList.add('is-visible');
    toastTimer = setTimeout(() => box.classList.remove('is-visible'), 2600);
  };

  /* ================================================================ settings: theme, sound, poem size */
  const settings = (() => {
    const root = document.documentElement;
    const themeButton = $('#themeToggle');
    const soundButton = $('#soundToggle');
    const themeColors = {light: '#f7f0ee', dark: '#00122d'};
    let sound = store.get('sound', true) !== false;
    let poemScale = Number(store.get('poemScale', 1)) || 1;

    const paintTheme = () => {
      const dark = root.dataset.theme === 'dark';
      themeButton.setAttribute('aria-pressed', String(dark));
      themeButton.title = dark ? 'حالت روشن' : 'حالت تاریک';
      $$('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', themeColors[root.dataset.theme]));
    };
    const paintSound = () => {
      soundButton.setAttribute('aria-pressed', String(sound));
      soundButton.title = sound ? 'جلوه‌های صوتی: روشن' : 'جلوه‌های صوتی: خاموش';
      $('use', soundButton).setAttribute('href', sound ? '#i-volume' : '#i-mute');
    };
    const applyPoemScale = () => root.style.setProperty('--poem-scale', String(poemScale));

    themeButton.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('falgir:theme', root.dataset.theme); } catch (_) { /* private mode */ } // read raw by the head script
      paintTheme();
    });
    // Follow the system while the visitor has not chosen a theme.
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', event => {
      let chosen = null;
      try { chosen = localStorage.getItem('falgir:theme'); } catch (_) { /* private mode */ }
      if (chosen) return;
      root.dataset.theme = event.matches ? 'dark' : 'light';
      paintTheme();
    });
    const toggleSound = () => {
      sound = !sound;
      store.set('sound', sound);
      paintSound();
      toast(sound ? 'جلوه‌های صوتی روشن شد' : 'جلوه‌های صوتی خاموش شد');
      if (sound) Sound.chime();
    };
    soundButton.addEventListener('click', toggleSound);
    $$('[data-poem-size]').forEach(button => button.addEventListener('click', () => {
      poemScale = Math.min(1.4, Math.max(.8, Math.round((poemScale + Number(button.dataset.poemSize) * .1) * 10) / 10));
      store.set('poemScale', poemScale);
      applyPoemScale();
    }));

    paintTheme(); paintSound(); applyPoemScale();
    return {get sound() { return sound; }, toggleSound};
  })();

  /* ================================================================ data: 495 ghazals, loaded once, lazily */
  const Divan = (() => {
    let request = null;
    const load = () => request ||= new Promise((resolve, reject) => {
      if (Array.isArray(window.FALGIR_DIVAN)) return resolve(window.FALGIR_DIVAN);
      const script = document.createElement('script');
      script.src = 'data/divan.js?v=1.0.0-final';
      script.async = true;
      // A failed or empty load (a proxy page served with status 200, say) is forgotten, so the next tap tries again.
      const fail = message => { request = null; script.remove(); reject(new Error(message)); };
      script.onload = () => Array.isArray(window.FALGIR_DIVAN) && window.FALGIR_DIVAN.length ? resolve(window.FALGIR_DIVAN) : fail('empty');
      script.onerror = () => fail('unavailable');
      document.head.append(script);
    });
    // A ghazal as the page needs it. Lines come in pairs: [first hemistich, second hemistich].
    const get = number => {
      const row = window.FALGIR_DIVAN?.[number - 1];
      if (!row) return null;
      const lines = row[0].split('\n');
      const couplets = [];
      for (let i = 0; i < lines.length; i += 2) couplets.push([lines[i], lines[i + 1] || '']);
      return {number, couplets, meaning: row[1], results: row[2].split('\n').map(line => line.replace(/^[\d۰-۹]+\s*[-–.)]\s*/, '').trim()).filter(Boolean)};
    };
    const count = () => window.FALGIR_DIVAN?.length || 495;
    const random = exclude => {
      const total = count();
      let n;
      do { n = 1 + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * total); } while (n === exclude && total > 1);
      return n;
    };
    return {load, get, count, random};
  })();

  /* ================================================================ sound: soft effects, only after a tap */
  const Sound = (() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    let context = null, master = null, noise = null, recording = null, recordingRequest = null;
    const ready = () => {
      if (!Context || !settings.sound) return null;
      try {
        if (!context) {
          context = new Context();
          master = context.createGain(); master.gain.value = .85; master.connect(context.destination);
          noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
          const data = noise.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        if (context.state === 'suspended') context.resume();
        return context;
      } catch (_) { return null; }
    };
    const bell = (frequency, delay, length, level, type = 'sine') => {
      const start = context.currentTime + delay;
      const osc = context.createOscillator(), gain = context.createGain();
      osc.type = type; osc.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + length);
      osc.connect(gain).connect(master);
      osc.start(start); osc.stop(start + length + .05);
    };
    const rustle = (delay, length, level, from, to) => {
      const start = context.currentTime + delay;
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      source.buffer = noise; source.loop = true;
      filter.type = 'bandpass'; filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(from, start); filter.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + length * .3);
      gain.gain.exponentialRampToValueAtTime(.0001, start + length);
      source.connect(filter).connect(gain).connect(master);
      source.start(start, Math.random() * .5); source.stop(start + length + .05);
    };
    // Recorded page turns (CC0), several clips in one small file: [start, length, loudest moment] in seconds.
    const clips = {page1: [.05, .505, .335], page2: [1.65, .559, .375], page3: [3.25, .709, .205], page4: [4.85, .776, .605], page5: [6.45, .829, .055], cover: [8.05, 1.389, 1.275]};
    const loadRecording = () => {
      if (recordingRequest || !ready()) return;
      recordingRequest = fetch('assets/sound/pages.m4a')
        .then(response => { if (!response.ok) throw new Error('unavailable'); return response.arrayBuffer(); })
        .then(bytes => new Promise((resolve, reject) => context.decodeAudioData(bytes, resolve, reject)))
        .then(buffer => { recording = buffer; })
        .catch(() => { recordingRequest = null; });
    };
    const paper = (name, peakAt, level = 1) => {
      if (!recording) return false;
      const [offset, length, loudest] = clips[name];
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = recording; gain.gain.value = level;
      source.connect(gain).connect(master);
      source.start(context.currentTime + Math.max(0, peakAt - loudest), offset, length);
      return true;
    };
    const play = effect => { if (ready()) { try { effect(); } catch (_) { /* never block the fal */ } } };
    return {
      warm: loadRecording,
      chime: () => play(() => { bell(880, 0, .5, .12); bell(1320, .07, .6, .07); }),
      bowl: () => play(() => { loadRecording(); bell(216, 0, 2.6, .18); bell(432, 0, 2.2, .14); bell(648.5, .01, 1.6, .05); }),
      cover: () => play(() => { if (!paper('cover', .95, .85)) { rustle(0, .75, .18, 240, 900); bell(92, .78, .32, .18, 'triangle'); } }),
      pages: () => play(() => [.4, .58, .76, .94, 1.12].forEach((at, i) => { if (!paper('page' + (i + 1), at + .45, .75)) rustle(at, .34, .12 + i * .01, 1500 + i * 260, 5200); })),
      reveal: () => play(() => [528, 660, 792, 1056].forEach((f, i) => bell(f, i * .11, 1.7 - i * .15, .11 - i * .015))),
      miss: () => play(() => { bell(330, 0, .5, .1); bell(247, .16, .7, .1); }),
    };
  })();

  /* ================================================================ the 3D book */
  const Book = (() => {
    const stage = $('#bookStage');
    const scene = $('#bookScene');
    const book = $('#book');
    const leaves = $$('#bookLeaves .leaf');

    // A manuscript page: ghazal number, a rule and up to seven couplets.
    const sheet = number => {
      const ghazal = Divan.get(number);
      const page = el('span', 'leaf-sheet');
      page.setAttribute('aria-hidden', 'true');
      page.append(el('em', '', 'غزل ' + fa(number)), el('u'));
      (ghazal?.couplets || []).slice(0, 7).forEach(([first, second]) => {
        const row = el('span');
        row.append(el('b', '', first), el('i', '', '✦'), el('b', '', second));
        page.append(row);
      });
      return page;
    };
    // The leaves count down to the chosen ghazal, so the last number seen is the one that is read.
    const fill = number => {
      const total = Divan.count();
      const wrap = n => ((n - 1 + total * 4) % total) + 1;
      leaves.forEach((leaf, index) => {
        const fromEnd = leaves.length - 1 - index;
        $('.leaf-front', leaf).replaceChildren(sheet(wrap(number - (fromEnd * 2 + 2))));
        $('.leaf-back', leaf).replaceChildren(sheet(wrap(number - (fromEnd * 2 + 1))));
      });
      $('#bookPage').replaceChildren(sheet(number));
    };
    const reset = () => {
      scene.classList.remove('is-divinating', 'is-opening');
      stage.classList.remove('is-busy');
    };
    return {stage, scene, book, fill, reset};
  })();

  /* ================================================================ divination */
  let busy = false;
  let current = null;
  // Bumped by Back/Forward; a fal still animating gives way to the visitor's navigation.
  let navTick = 0;

  const divine = async (number = null) => {
    if (busy) return;
    busy = true;
    const button = $('#divineButton');
    button.disabled = true;
    Book.stage.classList.add('is-busy');
    const quick = reducedMotion.matches;

    // Lift the book at once, so the tap is answered while the poems arrive.
    Book.scene.classList.add('is-divinating');
    Sound.bowl();
    const tick = navTick;
    const abandon = () => { Book.reset(); button.disabled = false; busy = false; };
    let ghazal = null;
    try {
      await Promise.all([Divan.load(), wait(quick ? 0 : 450)]);
      ghazal = Divan.get(number || Divan.random(current?.number));
    } catch (_) { /* handled below */ }
    if (tick !== navTick) return abandon();

    if (!ghazal) {
      Sound.miss();
      toast('دیوان بارگذاری نشد. اتصال را بررسی کنید و دوباره بزنید.');
      Book.reset(); button.disabled = false; busy = false;
      return;
    }

    Book.fill(ghazal.number);
    document.fonts?.load('1em IranNastaliq', 'حافظ').catch(() => {});
    Book.scene.classList.remove('is-divinating');
    Book.scene.classList.add('is-opening');
    Sound.cover();
    if (!quick) Sound.pages();
    await wait(quick ? 80 : 2550);
    if (tick !== navTick) return abandon();

    showResult(ghazal, {push: true});
    Sound.reveal();
    History.add(ghazal.number);
    // The book closes quietly behind the result, ready for the next fal.
    setTimeout(Book.reset, 400);
    button.disabled = false;
    busy = false;
  };

  /* ================================================================ result view */
  const homeView = $('#homeView');
  const resultView = $('#resultView');

  // Jump (not glide) to the top when the view changes.
  const jumpToTop = () => {
    const root = document.documentElement;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = '';
  };
  const swapView = (show, hide) => {
    hide.hidden = true;
    show.hidden = false;
    show.classList.remove('is-entering');
    void show.offsetWidth; // restart the entrance animation
    show.classList.add('is-entering');
    jumpToTop();
  };

  const renderPoem = ghazal => {
    const poem = $('#poem');
    poem.replaceChildren(...ghazal.couplets.map(([first, second], index) => {
      const row = el('p', 'beyt');
      row.style.setProperty('--i', index);
      const mark = el('span', 'beyt-mark'); mark.setAttribute('aria-hidden', 'true');
      row.append(el('span', 'mesra', first), mark, el('span', 'mesra', second));
      return row;
    }));
  };

  const showResult = (ghazal, {push = false, replace = false} = {}) => {
    current = ghazal;
    $('#ghazalTitle').textContent = 'غزل شمارهٔ ' + fa(ghazal.number);
    renderPoem(ghazal);
    $('#meaning').textContent = ghazal.meaning;
    const results = ghazal.results.length ? ghazal.results : [ghazal.meaning];
    const list = $('#resultList');
    const more = $('#moreButton');
    list.replaceChildren(...results.map(text => el('li', '', text)));
    // Long readings show three items first; the rest open on request.
    list.classList.toggle('is-collapsed', results.length > 4);
    more.hidden = results.length <= 4;
    more.setAttribute('aria-expanded', 'false');
    more.textContent = `نمایش ${fa(results.length - 3)} نتیجهٔ دیگر`;
    Player.load(ghazal.number);
    Share.prepare(ghazal);
    // Restart the card entrance animations.
    $$('.reading > .card').forEach(card => { card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; });

    document.title = `غزل ${fa(ghazal.number)} | فال‌گیر`;
    const url = Route.url(ghazal.number);
    // `inApp` marks entries this page added, so «بازگشت» can simply step back.
    if (push) history.pushState({g: ghazal.number, inApp: true}, '', url);
    else if (replace) history.replaceState({g: ghazal.number}, '', url);

    if (resultView.hidden) swapView(resultView, homeView);
    else window.scrollTo({top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth'});
    $('#ghazalTitle').focus({preventScroll: true});
  };

  const showHome = ({push = false} = {}) => {
    Player.stop();
    document.title = 'فال‌گیر | فال حافظ آنلاین با تعبیر و دکلمه';
    if (push) history.pushState({inApp: true}, '', Route.url(null));
    if (homeView.hidden) swapView(homeView, resultView);
    $('#divineButton').focus({preventScroll: true});
  };

  $('#moreButton').addEventListener('click', event => {
    const list = $('#resultList');
    const open = list.classList.toggle('is-collapsed') === false;
    event.currentTarget.setAttribute('aria-expanded', String(open));
    event.currentTarget.textContent = open ? 'نمایش کمتر' : `نمایش ${fa(list.children.length - 3)} نتیجهٔ دیگر`;
  });

  /* ================================================================ audio recitation */
  const Player = (() => {
    const audio = $('#audio');
    const card = $('.card--audio');
    const play = $('#playButton');
    const seek = $('#seek');
    const now = $('#timeNow');
    const total = $('#timeTotal');
    const error = $('#audioError');
    let number = 0;

    const paintProgress = () => {
      const duration = audio.duration;
      const ratio = Number.isFinite(duration) && duration > 0 ? audio.currentTime / duration : 0;
      if (document.activeElement !== seek) seek.value = String(Math.round(ratio * 1000));
      seek.style.setProperty('--p', (ratio * 100).toFixed(2) + '%');
      now.textContent = clock(audio.currentTime);
      total.textContent = clock(duration);
      seek.setAttribute('aria-valuetext', `${clock(audio.currentTime)} از ${clock(duration)}`);
    };
    const paintState = () => {
      const playing = !audio.paused && !audio.ended;
      card.classList.toggle('is-playing', playing);
      play.setAttribute('aria-label', playing ? 'توقف دکلمه' : 'پخش دکلمهٔ غزل');
    };

    const load = n => {
      number = n;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      error.hidden = true;
      seek.disabled = true;
      card.classList.remove('is-loading');
      paintProgress(); paintState();
    };
    const stop = () => { audio.pause(); };
    const toggle = () => {
      if (!number) return;
      if (!audio.getAttribute('src')) {
        audio.src = `audio/${number}.mp3`;
        card.classList.add('is-loading');
      }
      if (audio.paused) audio.play().catch(() => { card.classList.remove('is-loading'); });
      else audio.pause();
    };

    play.addEventListener('click', toggle);
    audio.addEventListener('play', paintState);
    audio.addEventListener('pause', paintState);
    audio.addEventListener('playing', () => card.classList.remove('is-loading'));
    audio.addEventListener('loadedmetadata', () => { seek.disabled = false; paintProgress(); });
    audio.addEventListener('timeupdate', paintProgress);
    audio.addEventListener('ended', () => { audio.currentTime = 0; paintProgress(); paintState(); });
    audio.addEventListener('error', () => {
      if (!audio.getAttribute('src')) return;
      card.classList.remove('is-loading');
      error.hidden = false;
      paintState();
    });
    seek.addEventListener('input', () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 1000 * audio.duration;
      paintProgress();
    });

    // Lock-screen and headset controls.
    if ('mediaSession' in navigator) {
      audio.addEventListener('play', () => {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({title: 'غزل ' + fa(number), artist: 'حافظ شیرازی', album: 'فال‌گیر', artwork: [{src: 'assets/img/apple-touch-icon.png', sizes: '180x180', type: 'image/png'}]});
        } catch (_) { /* older browsers */ }
      });
    }
    return {load, stop, toggle};
  })();

  /* ================================================================ copy, share, image, link, print */
  const Share = (() => {
    // A clean address for sharing: this page with only ?g=N.
    const link = n => { const url = new URL(location.href); url.search = '?g=' + n; url.hash = ''; return url.href; };
    const asText = ghazal => [
      `فال حافظ — غزل شمارهٔ ${fa(ghazal.number)}`,
      '',
      ghazal.couplets.map(([a, b]) => `${a}\n${b}`).join('\n\n'),
      '',
      'تعبیر:',
      ghazal.meaning,
      ...(ghazal.results.length ? ['', 'نتیجهٔ تفأل:', ...ghazal.results.map((line, i) => `${fa(i + 1)}. ${line}`)] : []),
      '',
      link(ghazal.number),
    ].join('\n');
    const excerpt = (text, limit) => {
      if (text.length <= limit) return text;
      const cut = text.slice(0, limit);
      return cut.slice(0, Math.max(cut.lastIndexOf(' '), limit * .6)).trim() + '…';
    };

    const copy = async text => {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Older browsers and non-secure pages (file://).
        const area = el('textarea');
        area.value = text; area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;opacity:0;inset:0 auto auto 0';
        document.body.append(area); area.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
        area.remove();
        return ok;
      }
    };
    const flash = button => { button.classList.add('is-done'); setTimeout(() => button.classList.remove('is-done'), 1400); };

    const copyText = async () => {
      if (!current) return;
      if (await copy(asText(current))) { toast('متن غزل، تعبیر و نتیجه کپی شد'); flash($('#copyButton')); }
      else toast('کپی نشد؛ متن را دستی انتخاب کنید.');
    };
    const copyLink = async () => {
      if (!current) return;
      if (await copy(link(current.number))) { toast('پیوند همین فال کپی شد'); flash($('#linkButton')); }
      else toast('کپی نشد.');
    };
    /* -------- the fal image: three sizes, five colour themes */
    // Sizes follow the common social formats: 4:5 and 3:4 feed posts and a 9:16 story.
    // The story keeps 200 px clear at top and bottom for the app's own bars, gives most of its
    // height to the poem (up to five couplets, never below 40 px) and a shorter reading.
    // pad: space inside the sheet; gap: space between couplets, as a share of the font size.
    const FORMATS = {
      post: {W: 1080, H: 1350, top: 64, bottom: 64, couplets: 2, readingLines: 6, label: 'پست ۴:۵'},
      portrait: {W: 1080, H: 1440, top: 64, bottom: 64, couplets: 3, readingLines: 7, label: 'پست ۳:۴', file: '3x4'},
      story: {W: 1080, H: 1920, top: 200, bottom: 200, couplets: 5, readingLines: 7, pad: 52, gap: .62, row: 1.62, readingSizes: [[30, 50], [28, 47], [26, 44]],
        head: [100, 84, 54], footGap: 88, label: 'استوری ۹:۱۶', file: 'story'},
    };
    // Every theme keeps the poem text at 7:1 or more against its sheet.
    const THEMES = {
      night: {name: 'شب', bg: ['#001634', '#0b2a57'], glow: 'rgba(187,4,75,.42)', pattern: 'rgba(195,200,214,.07)',
        sheet: '#fbf8f2', ink: '#1d2433', frame: '#bb044b', ornament: '#bb044b', title: '#ffffff', text: '#eef0f6', muted: '#c3c8d6', pill: '#bb044b', pillInk: '#ffffff', label: '#ff9cbd'},
      pomegranate: {name: 'انار', bg: ['#5a0124', '#a3033f'], glow: 'rgba(255,170,200,.22)', pattern: 'rgba(255,255,255,.07)',
        sheet: '#fff8f3', ink: '#24131a', frame: '#a3033f', ornament: '#a3033f', title: '#ffffff', text: '#fff3f6', muted: '#ffd3e1', pill: '#00193e', pillInk: '#ffffff', label: '#ffd3e1'},
      paper: {name: 'کاغذی', bg: ['#f6f4ef', '#e4e7ef'], glow: 'rgba(187,4,75,.1)', pattern: 'rgba(0,25,62,.05)',
        sheet: '#ffffff', ink: '#00193e', frame: '#bb044b', ornament: '#bb044b', title: '#00193e', text: '#1d2433', muted: '#4f5562', pill: '#00193e', pillInk: '#ffffff', label: '#bb044b'},
      slate: {name: 'سربی', bg: ['#2b2f3a', '#4f5562'], glow: 'rgba(195,200,214,.18)', pattern: 'rgba(195,200,214,.08)',
        sheet: '#f4f5f8', ink: '#1d2433', frame: '#70747f', ornament: '#bb044b', title: '#ffffff', text: '#eef0f6', muted: '#c3c8d6', pill: '#c3c8d6', pillInk: '#00193e', label: '#c3c8d6'},
      leather: {name: 'چرم و طلا', bg: ['#1c0306', '#4a0b13'], glow: 'rgba(217,164,65,.22)', pattern: 'rgba(217,164,65,.08)',
        sheet: '#f8f1e2', ink: '#2a1a10', frame: '#b08431', ornament: '#8a1020', title: '#f2cf7a', text: '#f8ecd6', muted: '#e3c98f', pill: '#d9a441', pillInk: '#24040a', label: '#f2cf7a'},
    };
    const prefs = {
      get theme() { const t = store.get('cardTheme', 'night'); return THEMES[t] ? t : 'night'; },
      set theme(v) { store.set('cardTheme', v); },
      get format() { const f = store.get('cardFormat', 'post'); return FORMATS[f] ? f : 'post'; },
      set format(v) { store.set('cardFormat', v); },
    };

    const roundRect = (g, x, y, w, h, r) => {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r);
      else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    };
    // An eight-pointed star (khatam), the classic Persian tile motif.
    const star = (g, cx, cy, r, inner = .42) => {
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const radius = i % 2 ? r * inner : r, angle = Math.PI / 8 * i - Math.PI / 2;
        g[i ? 'lineTo' : 'moveTo'](cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
      }
      g.closePath();
    };
    const wrapWords = (g, text, width, maxLines) => {
      const words = text.split(/\s+/).filter(Boolean), lines = [];
      let line = '';
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
        if (lines.length === maxLines) break;
      }
      if (lines.length < maxLines && line) lines.push(line);
      const used = lines.join(' ').split(/\s+/).length;
      if (used < words.length && lines.length) {
        let last = lines[lines.length - 1];
        while (last && g.measureText(last + '…').width > width) last = last.replace(/\s*\S+$/, '');
        lines[lines.length - 1] = last + '…';
      }
      return lines;
    };

    // Justified right-to-left text (canvas has no text-align: justify). The extra width of a line is
    // shared evenly between its words; the last line of a paragraph stays right-aligned, as in print.
    const justify = (g, line, right, width, y, last) => {
      g.textAlign = 'right';
      const words = line.split(' ').filter(Boolean);
      const sizes = words.map(word => g.measureText(word).width);
      const gap = words.length > 1 ? (width - sizes.reduce((a, b) => a + b, 0)) / (words.length - 1) : 0;
      // A line with very few words would open wide holes; such a line is set ragged instead.
      if (last || words.length < 2 || gap > g.measureText(' ').width * 4) { g.fillText(line, right, y); return; }
      let x = right;
      words.forEach((word, i) => { g.fillText(word, x, y); x -= sizes[i] + gap; });
    };

    const drawImage = async (ghazal, themeId = prefs.theme, formatId = prefs.format) => {
      const T = THEMES[themeId], F = FORMATS[formatId];
      const {W, H} = F, side = 72;
      await Promise.all(['110px "FalGir Title"', '52px IranNastaliq', '34px Vazirmatn', '700 34px Vazirmatn']
        .map(font => document.fonts?.load(font, 'فال حافظ غزل ۱۲۳').catch(() => {})));
      const canvas = el('canvas');
      canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d');
      g.direction = 'rtl'; g.textBaseline = 'middle';

      // Background: a soft gradient, one glow and a faint tile pattern; nothing busy behind text.
      const bg = g.createLinearGradient(0, 0, W * .4, H);
      bg.addColorStop(0, T.bg[0]); bg.addColorStop(1, T.bg[1]);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(W * .8, H * .08, 20, W * .8, H * .08, W);
      glow.addColorStop(0, T.glow); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      g.strokeStyle = T.pattern; g.lineWidth = 2;
      for (let y = 60, row = 0; y < H; y += 132, row++) for (let x = row % 2 ? 66 : 0; x < W + 66; x += 132) { star(g, x, y, 30); g.stroke(); }

      // Header: the title and the ghazal number.
      // head: [title size, title-to-number step, number-to-sheet step]; the story uses a tighter one.
      const [titleSize, afterTitle, afterPill] = F.head || [112, 92, 62];
      let y = F.top + 70;
      g.textAlign = 'center'; g.fillStyle = T.title; g.font = `${titleSize}px "FalGir Title", IranNastaliq, serif`;
      g.fillText('فال حافظ', W / 2, y);
      y += afterTitle;
      g.font = '700 32px Vazirmatn, sans-serif';
      const pillText = 'غزل شمارهٔ ' + fa(ghazal.number);
      const pillW = g.measureText(pillText).width + 64;
      g.fillStyle = T.pill; roundRect(g, (W - pillW) / 2, y - 30, pillW, 60, 30); g.fill();
      g.fillStyle = T.pillInk; g.fillText(pillText, W / 2, y + 2);
      y += afterPill;

      // Footer first, so the sheet and the reading can take the space in between.
      const footerY = H - F.bottom - 36;

      // Reading: the whole interpretation, never cut. The text steps down from 34 px to 26 px
      // until it fits the size's usual number of lines; the longest ones may use a few more.
      let reading = [], readingFont = 34, readingLine = 58;
      for (const [fontSize, lineHeight] of F.readingSizes || [[34, 58], [32, 54], [30, 51], [28, 48], [26, 45]]) {
        g.font = `${fontSize}px Vazirmatn, sans-serif`;
        reading = wrapWords(g, ghazal.meaning, W - side * 2, Infinity);
        readingFont = fontSize; readingLine = lineHeight;
        if (reading.length <= F.readingLines) break;
      }
      const readingH = 58 + reading.length * readingLine;
      const readingTop = footerY - (F.footGap || 96) - readingH;

      // The sheet with the couplets, set like a printed divan: first hemistich on the right, second on the left.
      const sheet = {x: side - 16, y, w: W - (side - 16) * 2, h: readingTop - 40 - y};
      g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
      g.fillStyle = T.sheet; roundRect(g, sheet.x, sheet.y, sheet.w, sheet.h, 38); g.fill(); g.restore();
      g.strokeStyle = T.frame; g.globalAlpha = .55; g.lineWidth = 2.5; roundRect(g, sheet.x + 18, sheet.y + 18, sheet.w - 36, sheet.h - 36, 26); g.stroke();
      g.globalAlpha = .3; g.lineWidth = 1.2; roundRect(g, sheet.x + 28, sheet.y + 28, sheet.w - 56, sheet.h - 56, 20); g.stroke();
      g.globalAlpha = 1; g.fillStyle = T.ornament;
      [[sheet.x + 18, sheet.y + 18], [sheet.x + sheet.w - 18, sheet.y + 18], [sheet.x + 18, sheet.y + sheet.h - 18], [sheet.x + sheet.w - 18, sheet.y + sheet.h - 18]]
        .forEach(([cx, cy]) => { star(g, cx, cy, 13, .5); g.fill(); });

      const pad = F.pad || 62;
      const inner = {x: sheet.x + 70, w: sheet.w - 140, top: sheet.y + pad, bottom: sheet.y + sheet.h - pad};
      const all = ghazal.couplets.filter(([a]) => a);
      const rowFor = s => s * (F.row || 1.78);
      // Nastaliq rises and falls far from its line, so couplets are kept apart by most of a line.
      const gapFor = s => Math.round(s * (F.gap || .9));
      const blockFor = s => rowFor(s) * 2 + gapFor(s);
      const room = inner.bottom - inner.top;
      // The largest size (54 px at most) at which `n` couplets fit both across and down the sheet.
      const fit = n => {
        g.font = '54px IranNastaliq, Vazirmatn, serif';
        const widest = Math.max(...all.slice(0, n).flat().map(line => g.measureText(line).width));
        let s = widest > inner.w * .86 ? Math.floor(54 * inner.w * .86 / widest) : 54;
        while (n * blockFor(s) - gapFor(s) > room && s > 36) s -= 2;
        return s;
      };
      // Keep as many couplets as fit at 40 px or more; otherwise drop one and let the text grow again.
      const minSize = F.minSize || 40;
      let count = Math.min(F.couplets, all.length);
      let size = fit(count);
      while (count > 1 && (size < minSize || count * blockFor(size) - gapFor(size) > room)) size = fit(--count);
      const block = blockFor(size);
      const used = count * block - gapFor(size);
      let cy = inner.top + (inner.bottom - inner.top - used) / 2 + rowFor(size) / 2;
      g.font = `${size}px IranNastaliq, Vazirmatn, serif`; g.fillStyle = T.ink;
      // The stepped layout (right, then left) separates the couplets without extra ornaments.
      all.slice(0, count).forEach(([first, second]) => {
        g.textAlign = 'right'; g.fillText(first, inner.x + inner.w, cy);
        g.textAlign = 'left'; g.fillText(second, inner.x, cy + rowFor(size));
        cy += block;
      });

      // Reading
      g.textAlign = 'right';
      g.fillStyle = T.label; g.font = '700 30px Vazirmatn, sans-serif';
      g.fillText('تعبیر فال', W - side, readingTop + 22);
      g.fillStyle = T.text; g.font = `${readingFont}px Vazirmatn, sans-serif`;
      reading.forEach((line, i) => justify(g, line, W - side, W - side * 2, readingTop + 58 + readingLine / 2 + i * readingLine, i === reading.length - 1));

      // Footer: an invitation and the address, with the brand on the other side.
      g.strokeStyle = T.muted; g.globalAlpha = .35; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(side, footerY - 44); g.lineTo(W - side, footerY - 44); g.stroke(); g.globalAlpha = 1;
      const host = location.host.replace(/^www\./, '');
      g.textAlign = 'right'; g.fillStyle = T.muted; g.font = '28px Vazirmatn, sans-serif';
      g.fillText('فال خودت را بگیر' + (host ? ' · ' : ''), W - side, footerY);
      if (host) {
        const lead = g.measureText('فال خودت را بگیر · ').width;
        g.save(); g.direction = 'ltr'; g.textAlign = 'right'; g.font = '700 28px Vazirmatn, sans-serif'; g.fillStyle = T.text;
        g.fillText(host, W - side - lead, footerY); g.restore();
      }
      g.textAlign = 'left'; g.fillStyle = T.title; g.font = '54px "FalGir Title", IranNastaliq, serif';
      g.fillText('فال‌گیر', side, footerY - 4);

      return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    };

    // Images are made once per ghazal, theme and size, and shared by the viewer, share and download.
    // A few recent ones are kept, so switching themes back and forth is instant and no picture
    // on screen loses its address while a newer one is being drawn.
    const made = new Map(); // key -> Promise<{key, number, blob, url}>
    const image = (ghazal, theme = prefs.theme, format = prefs.format) => {
      const key = [ghazal.number, theme, format].join(':');
      if (!made.has(key)) {
        made.set(key, drawImage(ghazal, theme, format).then(blob => {
          if (!blob) throw new Error('canvas');
          return {key, number: ghazal.number, blob, url: URL.createObjectURL(blob)};
        }).catch(error => { made.delete(key); throw error; }));
        while (made.size > 12) {
          const [oldest, entry] = made.entries().next().value;
          made.delete(oldest);
          entry.then(item => setTimeout(() => URL.revokeObjectURL(item.url), 60000), () => {});
        }
      }
      return made.get(key);
    };
    const fileOf = item => {
      const suffix = FORMATS[item.key.split(':')[2]]?.file;
      return new File([item.blob], `fal-hafez-${item.number}${suffix ? '-' + suffix : ''}.png`, {type: 'image/png'});
    };
    const caption = ghazal => {
      const [a, b] = ghazal.couplets[0];
      return `فال حافظ — غزل شمارهٔ ${fa(ghazal.number)}\n«${a} / ${b}»\n\nتعبیر: ${ghazal.meaning}\n\nفال کامل و دکلمهٔ این غزل:\n${link(ghazal.number)}`;
    };
    const download = item => {
      const a = el('a'); a.href = item.url; a.download = fileOf(item).name;
      document.body.append(a); a.click(); a.remove();
      toast('تصویر فال دانلود شد');
    };

    // Share: the fal image with the reading and the link as its caption.
    // Where files cannot be shared, the text goes to the clipboard and the image opens to be saved.
    const shareFal = async (button = $('#shareButton')) => {
      if (!current) return;
      const ghazal = current;
      button.disabled = true;
      try {
        let item = null;
        try { item = await image(ghazal); } catch (_) { item = null; }
        const title = `فال حافظ — غزل ${fa(ghazal.number)}`;
        const text = caption(ghazal);
        if (item && navigator.canShare?.({files: [fileOf(item)], text})) {
          try { await navigator.share({files: [fileOf(item)], title, text}); return; }
          catch (err) { if (err.name === 'AbortError') return; }
        }
        if (navigator.share && !item) {
          try { await navigator.share({title, text}); return; } catch (err) { if (err.name === 'AbortError') return; }
        }
        const copied = await copy(text);
        if (item) {
          Viewer.open();
          toast(copied ? 'متن و پیوند کپی شد؛ تصویر را از همین‌جا ذخیره یا کپی کنید.' : 'تصویر را از همین‌جا ذخیره کنید.');
        } else toast(copied ? 'متن و پیوند فال کپی شد' : 'اشتراک‌گذاری ممکن نشد.');
      } finally { button.disabled = false; }
    };

    /* -------- image viewer: zoom, pan, download, copy, share */
    const Viewer = (() => {
      const dialog = $('#imageDialog');
      const frame = $('#viewer');
      const img = $('#viewerImage');
      const status = $('#viewerStatus');
      const level = $('#zoomReset');
      const MIN = 1, MAX = 4;
      let scale = 1;
      const canCopy = !!(navigator.clipboard?.write && window.ClipboardItem);
      $('#viewerCopy').hidden = !canCopy;

      // Scale 1 fits the whole card in the frame; larger scales scroll inside it.
      const fitWidth = () => {
        const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1080 / 1350;
        return Math.min(frame.clientWidth - 24, (frame.clientHeight - 24) * ratio);
      };
      const zoom = (next, originX = .5, originY = .5) => {
        const before = {w: img.offsetWidth || 1, h: img.offsetHeight || 1};
        const anchorX = frame.scrollLeft + frame.clientWidth * originX;
        const anchorY = frame.scrollTop + frame.clientHeight * originY;
        scale = Math.min(MAX, Math.max(MIN, Math.round(next * 4) / 4));
        img.style.width = Math.round(fitWidth() * scale) + 'px';
        const kx = img.offsetWidth / before.w, ky = img.offsetHeight / before.h;
        frame.scrollLeft = anchorX * kx - frame.clientWidth * originX;
        frame.scrollTop = anchorY * ky - frame.clientHeight * originY;
        frame.classList.toggle('is-zoomed', scale > 1);
        level.textContent = fa(Math.round(scale * 100)) + '٪';
        $('#zoomOut').disabled = scale <= MIN;
        $('#zoomIn').disabled = scale >= MAX;
      };

      // Draws the card with the chosen theme and size; the old picture stays, dimmed, until the new one is ready.
      let ticket = 0;
      const render = async () => {
        if (!current) return;
        const ghazal = current, mine = ++ticket;
        frame.classList.add('is-busy');
        if (img.hidden) { status.hidden = false; status.textContent = 'در حال ساخت تصویر…'; }
        try {
          const item = await image(ghazal);
          if (mine !== ticket || !dialog.open || current !== ghazal) return;
          img.alt = `کارت فال حافظ، غزل ${fa(ghazal.number)}، تم ${THEMES[prefs.theme].name}: بیت‌های آغازین و تعبیر`;
          img.src = item.url;
          await img.decode().catch(() => {});
          img.hidden = false; status.hidden = true;
          zoom(1);
        } catch (_) { status.hidden = false; status.textContent = 'ساخت تصویر در این مرورگر ممکن نشد.'; }
        finally { if (mine === ticket) frame.classList.remove('is-busy'); }
      };

      // Theme swatches and the post/story switch, built from the same lists the drawing uses.
      const radios = (box, entries, selected, choose) => {
        box.replaceChildren(...entries.map(([id, label, paint]) => {
          const button = el('button', box.id === 'themeSwatches' ? 'swatch' : 'segment');
          button.type = 'button'; button.dataset.id = id;
          button.setAttribute('role', 'radio');
          if (paint) { button.style.setProperty('--a', paint[0]); button.style.setProperty('--b', paint[1]); button.style.setProperty('--c', paint[2]); button.setAttribute('aria-label', label); button.title = label; }
          else button.textContent = label;
          button.addEventListener('click', () => { choose(id); paintRadios(box, id); render(); });
          return button;
        }));
        paintRadios(box, selected);
        // Arrow keys move the choice, as in any radio group.
        box.onkeydown = event => {
          const keys = {ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1};
          if (!(event.key in keys)) return;
          event.preventDefault();
          const items = [...box.children], at = items.indexOf(document.activeElement);
          const next = items[(at + keys[event.key] + items.length) % items.length];
          next.focus(); next.click();
        };
      };
      const paintRadios = (box, id) => [...box.children].forEach(button => {
        const on = button.dataset.id === id;
        button.setAttribute('aria-checked', String(on));
        button.tabIndex = on ? 0 : -1;
      });
      radios($('#themeSwatches'), Object.entries(THEMES).map(([id, t]) => [id, 'تم ' + t.name, [t.bg[0], t.bg[1], t.sheet]]), prefs.theme, id => { prefs.theme = id; });
      radios($('#formatSwitch'), Object.entries(FORMATS).map(([id, f]) => [id, f.label]), prefs.format, id => { prefs.format = id; });

      const open = async () => {
        if (!current || dialog.open) return;
        $('#imageTitle').textContent = 'تصویر فال — غزل ' + fa(current.number);
        img.hidden = true;
        Dialogs.open('image');
        await render();
        frame.focus({preventScroll: true});
      };

      $('#zoomIn').addEventListener('click', () => zoom(scale + .5));
      $('#zoomOut').addEventListener('click', () => zoom(scale - .5));
      level.addEventListener('click', () => zoom(1));
      // Double-click (or double-tap) zooms in on that point, or back out.
      img.addEventListener('dblclick', event => {
        const box = frame.getBoundingClientRect();
        zoom(scale > 1 ? 1 : 2.5, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
      });
      // Ctrl + wheel or trackpad pinch zooms; a plain wheel scrolls.
      frame.addEventListener('wheel', event => {
        if (!event.ctrlKey || img.hidden) return;
        event.preventDefault();
        const box = frame.getBoundingClientRect();
        zoom(scale * (event.deltaY < 0 ? 1.25 : .8), (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
      }, {passive: false});
      // Drag to pan a zoomed image (mouse); touch screens pan natively.
      let drag = null;
      frame.addEventListener('pointerdown', event => {
        if (scale <= 1 || event.pointerType === 'touch') return;
        drag = {x: event.clientX, y: event.clientY, left: frame.scrollLeft, top: frame.scrollTop};
        frame.setPointerCapture(event.pointerId);
        frame.classList.add('is-dragging');
      });
      frame.addEventListener('pointermove', event => {
        if (!drag) return;
        frame.scrollLeft = drag.left - (event.clientX - drag.x);
        frame.scrollTop = drag.top - (event.clientY - drag.y);
      });
      const endDrag = () => { drag = null; frame.classList.remove('is-dragging'); };
      frame.addEventListener('pointerup', endDrag);
      frame.addEventListener('pointercancel', endDrag);
      dialog.addEventListener('keydown', event => {
        if (event.target.closest('button, [role="radiogroup"]')) return;
        if (event.key === '+' || event.key === '=' || event.code === 'NumpadAdd') { event.preventDefault(); zoom(scale + .5); }
        else if (event.key === '-' || event.code === 'NumpadSubtract') { event.preventDefault(); zoom(scale - .5); }
        else if (event.key === '0' || event.key === '۰') { event.preventDefault(); zoom(1); }
      });
      // Refit whenever the frame changes size: window resize, rotation, or the layout around it.
      const refit = () => { if (dialog.open && !img.hidden) zoom(scale); };
      if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(refit)).observe(frame);
      else addEventListener('resize', refit);

      $('#viewerDownload').addEventListener('click', async () => { if (current) download(await image(current)); });
      $('#viewerOpen').addEventListener('click', async () => { if (current) window.open((await image(current)).url, '_blank', 'noopener'); });
      $('#viewerShare').addEventListener('click', event => shareFal(event.currentTarget));
      $('#viewerCopy').addEventListener('click', () => {
        if (!current) return;
        // Safari needs the clipboard write to start inside the tap, so the image is passed as a promise.
        const blob = image(current).then(item => item.blob);
        navigator.clipboard.write([new ClipboardItem({'image/png': blob})])
          .then(() => toast('تصویر کپی شد؛ در پیام‌رسان بچسبانید.'), () => toast('کپی تصویر در این مرورگر ممکن نشد؛ دانلود کنید.'));
      });
      return {open};
    })();

    // Print: make sure the Nastaliq font is ready, so the paper shows the real lettering.
    // The paper header and footer are filled for the print button and for Ctrl/⌘ + P alike.
    const fillPrint = () => {
      if (!current) return;
      $('#printDate').textContent = new Intl.DateTimeFormat('fa-IR', {year: 'numeric', month: 'long', day: 'numeric'}).format(new Date());
      $('#printLink').textContent = decodeURI(link(current.number));
    };
    addEventListener('beforeprint', fillPrint);
    const print = async () => {
      if (!current) return;
      fillPrint();
      await Promise.race([document.fonts?.load('1em IranNastaliq', 'حافظ'), wait(1500)]).catch(() => {});
      window.print();
    };

    $('#copyButton').addEventListener('click', copyText);
    $('#linkButton').addEventListener('click', copyLink);
    $('#shareButton').addEventListener('click', () => shareFal());
    $('#imageButton').addEventListener('click', () => Viewer.open());
    $('#printButton').addEventListener('click', print);
    // The share image is drawn in the background when a fal appears. Share then has it ready
    // and can open the share sheet while the tap still counts (Safari is strict about this).
    const prepare = ghazal => {
      const idle = window.requestIdleCallback || (fn => setTimeout(fn, 900));
      idle(() => { if (current === ghazal) image(ghazal).catch(() => {}); }, {timeout: 2500});
    };
    return {prepare};
  })();

  /* ================================================================ dialogs */
  const Dialogs = (() => {
    const open = id => {
      const dialog = $('#' + id + 'Dialog');
      if (!dialog || dialog.open) return;
      $$('dialog[open]').forEach(d => d.close());
      if (id === 'search') Search.prepare();
      if (id === 'history') History.render();
      dialog.showModal();
      if (id === 'search') $('#searchInput').focus();
    };
    $$('[data-open]').forEach(button => button.addEventListener('click', () => open(button.dataset.open)));
    $$('dialog').forEach(dialog => {
      $$('[data-close]', dialog).forEach(button => button.addEventListener('click', () => dialog.close()));
      // A click on the backdrop (outside the box) closes the dialog.
      // Only a press that starts and ends on the backdrop closes it (not a text selection dragged out).
      let fromBackdrop = false;
      dialog.addEventListener('pointerdown', event => { fromBackdrop = event.target === dialog; });
      dialog.addEventListener('click', event => {
        if (event.target !== dialog || !fromBackdrop) return;
        const box = dialog.getBoundingClientRect();
        const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
        if (!inside) dialog.close();
      });
    });
    return {open, closeAll: () => $$('dialog[open]').forEach(d => d.close())};
  })();

  /* ================================================================ search */
  const Search = (() => {
    const input = $('#searchInput');
    const list = $('#searchResults');
    const status = $('#searchStatus');
    let index = null, timer = 0;

    // Same-length normalisation, so a match can be highlighted in the original text.
    const fold = text => text
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[أإٱآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ؤ/g, 'و')
      .replace(/[‌‏ ]/g, ' ').toLowerCase();
    const DIACRITICS = /[ً-ٰٟٕٔ]/g;
    const clean = text => fold(text).replace(DIACRITICS, '');
    const build = () => index ||= window.FALGIR_DIVAN.map((row, i) => ({number: i + 1, lines: row[0].split('\n'), folded: row[0].split('\n').map(clean)}));

    const item = (number, line, query) => {
      const li = el('li');
      const button = el('button', 'result-item');
      button.type = 'button';
      button.append(el('span', 'result-num', 'غزل ' + fa(number)));
      const text = el('span', 'result-line');
      const at = query ? clean(line).indexOf(query) : -1;
      // Highlight only when the cleaned line keeps the original length (no diacritics in it).
      if (at >= 0 && clean(line).length === line.length) {
        const mark = el('mark', '', line.slice(at, at + query.length));
        text.append(line.slice(0, at), mark, line.slice(at + query.length));
      } else text.textContent = line;
      button.append(text);
      button.addEventListener('click', async () => {
        Dialogs.closeAll();
        // From the home page the book opens; over a fal already on screen, the new one is shown at once.
        if (!homeView.hidden) return divine(number);
        await Divan.load();
        showResult(Divan.get(number), {push: true});
        History.add(number);
      });
      li.append(button);
      return li;
    };

    const run = () => {
      if (!window.FALGIR_DIVAN) { status.textContent = 'در حال آماده‌سازی دیوان…'; return; }
      const raw = input.value.trim();
      const number = Number(toLatinDigits(raw));
      const entries = build();
      if (!raw) {
        status.textContent = 'شماره یا واژه‌ای بنویسید. چند غزل نخست:';
        list.replaceChildren(...entries.slice(0, 8).map(e => item(e.number, e.lines[0])));
        return;
      }
      if (/^\d+$/.test(toLatinDigits(raw))) {
        if (number >= 1 && number <= entries.length) {
          status.textContent = 'غزل شمارهٔ ' + fa(number);
          list.replaceChildren(item(number, entries[number - 1].lines[0]));
        } else {
          status.textContent = `شماره باید بین ۱ تا ${fa(entries.length)} باشد.`;
          list.replaceChildren();
        }
        return;
      }
      const query = clean(raw).replace(/\s+/g, ' ');
      if (query.length < 2) { status.textContent = 'دست‌کم دو حرف بنویسید.'; list.replaceChildren(); return; }
      const found = [];
      for (const entry of entries) {
        const at = entry.folded.findIndex(line => line.includes(query));
        if (at >= 0) found.push([entry.number, entry.lines[at]]);
      }
      status.textContent = found.length ? `${fa(found.length)} غزل پیدا شد${found.length > 40 ? '؛ ۴۰ مورد نخست:' : ''}` : 'غزلی با این واژه پیدا نشد.';
      list.replaceChildren(...found.slice(0, 40).map(([n, line]) => item(n, line, query)));
    };

    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 140); });
    $('#searchForm').addEventListener('submit', event => {
      event.preventDefault();
      // Results are refreshed after a short pause; Enter must not pick from the previous list.
      clearTimeout(timer);
      run();
      $('#searchResults .result-item')?.click();
    });
    // Arrow keys move between the input and the results.
    $('#searchDialog').addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = [input, ...$$('#searchResults .result-item')];
      const at = items.indexOf(document.activeElement);
      if (at < 0) return;
      event.preventDefault();
      items[Math.min(items.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)))].focus();
    });
    return {prepare: () => { Divan.load().then(run, () => { status.textContent = 'دیوان بارگذاری نشد.'; }); run(); }};
  })();

  /* ================================================================ history (on this device only) */
  const History = (() => {
    const list = $('#historyList');
    const empty = $('#historyEmpty');
    const clear = $('#historyClear');
    const date = new Intl.DateTimeFormat('fa-IR', {month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'});
    const read = () => (store.get('history', []) || []).filter(entry => Number.isInteger(entry?.n) && entry.n > 0);
    const add = number => {
      const entries = read().filter(entry => entry.n !== number);
      entries.unshift({n: number, t: Date.now()});
      store.set('history', entries.slice(0, 10));
    };
    const render = () => {
      const entries = read();
      empty.hidden = entries.length > 0;
      clear.hidden = entries.length === 0;
      list.replaceChildren(...entries.map(entry => {
        const li = el('li');
        const button = el('button', 'result-item');
        button.type = 'button';
        const first = window.FALGIR_DIVAN?.[entry.n - 1]?.[0].split('\n')[0] || '';
        button.append(el('span', 'result-num', 'غزل ' + fa(entry.n)), el('span', 'result-line', first), el('span', 'result-date', date.format(entry.t)));
        button.addEventListener('click', async () => {
          Dialogs.closeAll();
          await Divan.load();
          showResult(Divan.get(entry.n), {push: true});
        });
        li.append(button);
        return li;
      }));
      if (!window.FALGIR_DIVAN && entries.length) Divan.load().then(render, () => {});
    };
    clear.addEventListener('click', () => { store.set('history', []); render(); toast('فهرست پاک شد'); });
    return {add, render};
  })();

  /* ================================================================ routing: ?g=123 opens a ghazal */
  const Route = (() => {
    const url = number => {
      const next = new URL(location.href);
      next.hash = '';
      if (number) next.searchParams.set('g', String(number)); else next.searchParams.delete('g');
      return next.pathname + next.search;
    };
    const fromUrl = () => {
      const n = Number(toLatinDigits(new URL(location.href).searchParams.get('g') || ''));
      return Number.isInteger(n) && n >= 1 && n <= 495 ? n : null;
    };
    return {url, fromUrl};
  })();

  window.addEventListener('popstate', async () => {
    navTick++;
    Dialogs.closeAll();
    const number = Route.fromUrl();
    if (!number) return showHome();
    try { await Divan.load(); showResult(Divan.get(number)); } catch (_) { showHome(); }
  });

  /* ================================================================ wiring */
  $('#divineButton').addEventListener('click', () => divine());
  $('#againButton').addEventListener('click', () => { showHome({push: true}); setTimeout(() => divine(), reducedMotion.matches ? 0 : 350); });
  $('#backButton').addEventListener('click', () => {
    if (history.state?.inApp) history.back();
    else showHome({push: true});
  });
  Book.book.addEventListener('click', () => divine());
  Book.book.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); divine(); }
  });
  // Warm everything the fal needs as soon as the visitor shows interest.
  const warm = () => { Divan.load().catch(() => {}); Sound.warm(); };
  ['pointerenter', 'focus', 'touchstart'].forEach(type => Book.book.addEventListener(type, warm, {once: true, passive: true}));
  $('#divineButton').addEventListener('pointerenter', warm, {once: true});

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    const typing = target.closest?.('input, textarea, select, [contenteditable="true"]');
    const inDialog = !!$('dialog[open]');
    if (typing || inDialog) return;
    // Physical keys, so the shortcuts also work with a Persian keyboard layout.
    if (event.code === 'Slash' || event.key === '/') { event.preventDefault(); Dialogs.open('search'); }
    else if (event.code === 'KeyM') settings.toggleSound();
    // Space starts a fal from the home view when no control has focus (buttons keep their own Space).
    else if (event.key === ' ' && !homeView.hidden && (target === document.body || target.id === 'main')) { event.preventDefault(); divine(); }
  });

  /* ================================================================ motion details */
  document.documentElement.classList.add('js');
  const calm = () => reducedMotion.matches;
  // The book leans toward a mouse pointer (not on touch screens).
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const stage = Book.stage, book = Book.book;
    let frame = 0;
    stage.addEventListener('pointermove', event => {
      if (calm() || busy) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = book.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / (box.width * 1.2)));
        const y = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / (box.height * 1.2)));
        book.style.setProperty('--tilt-y', (x * 10).toFixed(2) + 'deg');
        book.style.setProperty('--tilt-x', (-y * 7).toFixed(2) + 'deg');
        stage.classList.add('is-tilting');
      });
    });
    stage.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      stage.classList.remove('is-tilting');
      book.style.removeProperty('--tilt-y');
      book.style.removeProperty('--tilt-x');
    });
  }
  // The three steps rise into view one after another.
  if ('IntersectionObserver' in window && !calm()) {
    const seen = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      seen.unobserve(entry.target);
    }), {rootMargin: '0px 0px -8% 0px'});
    $$('.step').forEach((step, index) => { step.classList.add('reveal'); step.style.setProperty('--d', index); seen.observe(step); });
  }

  /* ================================================================ start */
  const start = async () => {
    const number = Route.fromUrl();
    if (number) {
      try {
        await Divan.load();
        showResult(Divan.get(number), {replace: true});
        History.add(number);
      } catch (_) { toast('دیوان بارگذاری نشد.'); }
    }
    // Fetch the poems in the background once the page is idle.
    (window.requestIdleCallback || (fn => setTimeout(fn, 1500)))(() => Divan.load().catch(() => {}), {timeout: 4000});
  };
  start();

  // Offline support on http(s) only (service workers do not run from file://).
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
