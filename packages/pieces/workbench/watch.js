/** Runs in the page before anything else and counts what a piece leaves running. */
(() => {
  const frame = window.requestAnimationFrame.bind(window);
  const stats = { frames: 0, spent: 0, longest: 0 };
  window.requestAnimationFrame = (run) =>
    frame((now) => {
      const from = performance.now();
      run(now);
      const took = performance.now() - from;
      stats.frames += 1;
      stats.spent += took;
      stats.longest = Math.max(stats.longest, took);
    });
  const open = new Map();
  const key = (target, type) => `${target === window ? 'window' : 'document'} ${type}`;
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    target.addEventListener = (type, run, options) => {
      // Only what the source adds. React and the test browser listen as well.
      if (!/\/src\//.test(new Error().stack ?? '')) return add(type, run, options);
      const list = open.get(key(target, type)) ?? new Set();
      list.add(run);
      open.set(key(target, type), list);
      options?.signal?.addEventListener('abort', () => list.delete(run));
      if (options?.once) return add(type, (event) => { list.delete(run); if (typeof run === 'function') run.call(target, event); else run.handleEvent(event); }, options);
      return add(type, run, options);
    };
    target.removeEventListener = (type, run, options) => {
      open.get(key(target, type))?.delete(run);
      return remove(type, run, options);
    };
  }
  window.watch = {
    stats,
    reset: () => Object.assign(stats, { frames: 0, spent: 0, longest: 0 }),
    listeners: () => Object.fromEntries([...open].filter(([, set]) => set.size).map(([name, set]) => [name, set.size])),
    wait: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
    settle: () => new Promise((resolve) => frame(() => frame(() => resolve()))),
  };
})();
