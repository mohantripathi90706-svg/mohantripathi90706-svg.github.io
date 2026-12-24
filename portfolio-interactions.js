
(() => {
  'use strict';
  const root = document.documentElement;
  const theme = document.querySelector('.theme-toggle');
  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    theme.title = dark ? 'Light theme' : 'Dark theme';
    theme.setAttribute('aria-pressed', String(dark));
  }
  if (theme) {
    syncTheme();
    theme.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
      syncTheme();
    });
  }

  const board = document.querySelector('.trace-board');
  if (!board) return;
  const grid = board.querySelector('.trace-grid');
  const square = board.querySelector('.trace-square');
  const toggle = document.querySelector('.trace-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const n = 8;

  // Hilbert traversal: rotate/reflection at each scale gives an adjacent path.
  function coordinate(d) {
    let x = 0, y = 0;
    for (let s = 1, t = d; s < n; s *= 2, t = Math.floor(t / 4)) {
      const rx = 1 & (t >> 1), ry = 1 & (t ^ rx);
      if (ry === 0) {
        if (rx === 1) { x = s - 1 - x; y = s - 1 - y; }
        [x, y] = [y, x];
      }
      x += s * rx; y += s * ry;
    }
    return [x, y];
  }
  const path = Array.from({length:n*n}, (_, i) => coordinate(i));
  const cells = path.map(() => {
    const cell = document.createElement('span');
    cell.className = 'trace-cell';
    grid.append(cell);
    return cell;
  });
  let step = 0, direction = 1, timer, paused = reduced.matches, visible = true;
  const trail = [];
  function render() {
    const [x, y] = path[step];
    square.style.transform = 'translate(' + (x * 100) + '%, ' + (y * 100) + '%)';
    const cell = cells[y*n+x];
    trail.push(cell);
    if (trail.length > 9) {
      const old = trail.shift();
      if (!trail.includes(old)) old.classList.remove('trail');
    }
    cell.classList.add('trail');
  }
  function tick() {
    if (step + direction < 0 || step + direction >= path.length) direction *= -1;
    step += direction;
    render();
  }
  function schedule() {
    clearInterval(timer);
    if (!paused && visible && !document.hidden) timer = setInterval(tick, 360);
    toggle.textContent = paused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', paused ? 'Play Hilbert curve animation' : 'Pause Hilbert curve animation');
    toggle.setAttribute('aria-pressed', String(paused));
  }
  toggle.addEventListener('click', () => { paused = !paused; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', event => { paused = event.matches; schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(board);
  }
  render(); schedule();
})();
