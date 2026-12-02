/* Studio layer: screen players.
   [data-player] holds .slide figures inside a .screen. Optional parts:
   .walk-steps buttons (one per frame), .walk-cap (t / d slots),
   and [data-prev] [data-next] [data-toggle].
   Frames carry data-t (title) and data-d (description).
   data-player="5200" sets ms per frame; data-autoplay="false" makes it click-only. */
(function players() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-player]').forEach(root => {
    const frames = [...root.querySelectorAll('.slide')];
    if (!frames.length) return;
    const steps = [...root.querySelectorAll('.walk-steps button')];
    const cap = root.querySelector('.walk-cap .txt-slot');
    const interval = +root.dataset.player || 5200;
    const auto = root.dataset.autoplay !== 'false' && !reduce;
    const panOn = root.dataset.pan !== 'off' && !reduce;

    let i = 0, timer = null, startedAt = 0, remaining = interval;
    let playing = auto, inView = false, hover = false;

    root.style.setProperty('--dur', interval + 'ms');
    if (!auto) root.classList.add('stopped');
    if (reduce) root.classList.add('reduce');

    function setPan(f) {
      const img = f.querySelector('img'), scr = f.closest('.screen');
      if (!img || !scr || !panOn) return;
      const measure = () => {
        const d = img.getBoundingClientRect().height - scr.clientHeight;
        img.classList.toggle('pans', d > 12);
        img.style.setProperty('--pan', d > 12 ? -d + 'px' : '0px');
      };
      if (img.complete && img.naturalHeight) measure(); else img.addEventListener('load', measure, { once: true });
    }

    function render(prev) {
      frames.forEach((f, k) => {
        f.classList.toggle('on', k === i);
        f.classList.toggle('was', k === prev && prev !== i);
        f.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      steps.forEach((s, k) => {
        s.setAttribute('aria-current', k === i ? 'step' : 'false');
        s.classList.toggle('done', k < i);
      });
      const f = frames[i];
      if (cap) {
        cap.innerHTML = `<div class="txt"><span class="t">${f.dataset.t || ''}</span><span class="d">${f.dataset.d || ''}</span></div>`;
      }
      // restart the active progress bar
      const bar = steps[i] && steps[i].querySelector('.bar i');
      if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      // restart the pan
      const img = f.querySelector('img');
      if (img) { img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; }
      setPan(f);
    }

    function startTimer() {
      clearTimeout(timer); timer = null;
      const go = playing && inView && !hover;
      root.classList.toggle('paused', !go && playing);
      if (!go) return;
      startedAt = performance.now();
      timer = setTimeout(() => show(i + 1), remaining);
    }
    function holdTimer() {
      if (timer) { clearTimeout(timer); timer = null; remaining = Math.max(400, remaining - (performance.now() - startedAt)); }
      if (playing) root.classList.add('paused');
    }

    function show(n) {
      const prev = i;
      i = (n + frames.length) % frames.length;
      remaining = interval;
      render(prev);
      startTimer();
    }

    steps.forEach((s, k) => s.addEventListener('click', () => show(k)));
    root.querySelector('[data-prev]')?.addEventListener('click', () => show(i - 1));
    root.querySelector('[data-next]')?.addEventListener('click', () => show(i + 1));
    root.querySelector('[data-toggle]')?.addEventListener('click', e => {
      if (reduce) { show(i + 1); return; }
      playing = !playing;
      root.classList.toggle('stopped', !playing);
      e.currentTarget.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      if (playing) show(i + 1); else holdTimer();
    });
    root.addEventListener('keydown', e => {
      if (!e.target.closest('.walk-steps')) return;
      if (e.key === 'ArrowRight') { show(i + 1); steps[i] && steps[i].focus(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(i - 1); steps[i] && steps[i].focus(); e.preventDefault(); }
    });

    const stage = root.querySelector('.stage');
    if (stage && root.dataset.hoverPause !== 'false') {
      stage.addEventListener('pointerenter', () => { hover = true; holdTimer(); });
      stage.addEventListener('pointerleave', () => { hover = false; startTimer(); });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        const was = inView;
        inView = e.isIntersecting;
        if (inView && !was) startTimer(); else if (!inView && was) holdTimer();
      }, { threshold: .35 }).observe(root);
    } else { inView = true; }

    addEventListener('resize', () => setPan(frames[i]));
    render(-1);
  });
})();
