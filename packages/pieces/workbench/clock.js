/**
 * Runs in the page before anything else. Time only passes when the film tool
 * says so, which makes every frame exact on a slow machine too.
 */
(() => {
  const real = {
    frame: window.requestAnimationFrame.bind(window),
    timeout: window.setTimeout.bind(window),
    now: performance.now.bind(performance),
  };
  const STEP = 1000 / 60;
  let now = 0;
  let count = 0;
  const frames = new Map();
  const timers = new Map();
  const start = Date.now();
  window.requestAnimationFrame = (run) => (frames.set((count += 1), run), count);
  window.cancelAnimationFrame = (id) => void frames.delete(id);
  window.setTimeout = (run, wait = 0, ...args) => (timers.set((count += 1), { run, args, at: now + Math.max(0, Number(wait) || 0) }), count);
  window.setInterval = (run, wait = 0, ...args) => {
    const every = Math.max(4, Number(wait) || 0);
    timers.set((count += 1), { run, args, at: now + every, every });
    return count;
  };
  window.clearTimeout = window.clearInterval = (id) => void timers.delete(id);
  performance.now = () => now;
  Date.now = () => start + now;

  const seen = new WeakMap();
  /** Ended, but still holding its last frame. */
  const ended = new WeakSet();
  /** Stopped by the style sheet. Once a script paused it for us, the browser no longer says so. */
  const isHeld = (animation) => {
    if (!(animation instanceof CSSAnimation) || !animation.effect?.target) return false;
    const { animationName, animationPlayState } = getComputedStyle(animation.effect.target, animation.effect.pseudoElement);
    const states = animationPlayState.split(', ');
    return states[Math.max(0, animationName.split(', ').indexOf(animation.animationName)) % states.length] === 'paused';
  };
  /** Puts every CSS and Web Animation where it belongs at this moment. */
  const place = () => {
    for (const animation of document.getAnimations()) {
      if (animation.timeline !== document.timeline) continue;
      if (ended.has(animation)) {
        if (animation.playState === 'finished') continue;
        ended.delete(animation);
      }
      if (!seen.has(animation)) {
        // An author who paused it wants it to wait.
        if (animation.playState === 'paused') continue;
        seen.set(animation, now);
        animation.pause();
      }
      if (isHeld(animation)) {
        seen.set(animation, now - Number(animation.currentTime ?? 0) / (animation.playbackRate || 1));
        continue;
      }
      const { endTime, iterations } = animation.effect.getComputedTiming();
      const at = (now - seen.get(animation)) * animation.playbackRate;
      if (iterations !== Infinity && at >= Number(endTime)) {
        animation.finish();
        seen.delete(animation);
        ended.add(animation);
      } else animation.currentTime = at;
    }
  };
  /** React and observers work in tasks of their own. Let them. */
  const breathe = () => new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => { port1.close(); resolve(); };
    port2.postMessage(0);
  });
  const settle = () => new Promise((resolve) => real.frame(() => real.frame(() => resolve())));

  window.clock = {
    settle,
    place,
    /** How long the longest movement still takes, leaving out what never ends. */
    left() {
      place();
      return Math.max(
        0,
        ...document
          .getAnimations()
          .filter((animation) => animation.timeline === document.timeline && !ended.has(animation) && animation.effect.getComputedTiming().iterations !== Infinity)
          .map((animation) => (Number(animation.effect.getComputedTiming().endTime) - Number(animation.currentTime ?? 0)) / (Math.abs(animation.playbackRate) || 1)),
      );
    },
    /** Goes on until no script asks for another frame, at most this long. Returns how long it took. */
    async rest(most) {
      let took = 0;
      while (frames.size && took < most) {
        await window.clock.advance(100);
        took += 100;
      }
      return took < most ? took : 0;
    },
    async advance(milliseconds) {
      const until = now + milliseconds;
      place();
      while (now < until - 0.01) {
        now = Math.min(until, now + STEP);
        for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
          if (timer.at > now || !timers.has(id)) continue;
          if (timer.every) timer.at += timer.every;
          else timers.delete(id);
          if (typeof timer.run === 'function') timer.run(...timer.args);
        }
        const due = [...frames.values()];
        frames.clear();
        for (const run of due) run(now);
        await breathe();
        await breathe();
        place();
      }
      await settle();
      place();
    },
  };
})();
