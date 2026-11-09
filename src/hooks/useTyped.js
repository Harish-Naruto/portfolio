import { useEffect, useRef, useState } from "react";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------------------
   TYPEWRITER
   Reveals a string one character at a time. This is content substitution,
   not a CSS transition on a layout property, so it stays inside B7: nothing
   animates but the text that is already there.

   Under reduced motion the whole string is present on the first render.
   --------------------------------------------------------------------------- */
export function useTypewriter(text, { cps = 72, delay = 0 } = {}) {
  const full = String(text ?? "");
  const [count, setCount] = useState(() => (prefersReducedMotion() ? full.length : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setCount(full.length);
      return undefined;
    }
    if (!full) {
      setCount(0);
      return undefined;
    }

    setCount(0);
    let frame = 0;
    let timer = 0;
    const started = () => {
      const stepMs = 1000 / cps;
      let last = performance.now();
      let shown = 0;

      const tick = (now) => {
        const elapsed = now - last;
        if (elapsed >= stepMs) {
          const steps = Math.floor(elapsed / stepMs);
          shown = Math.min(shown + steps, full.length);
          last = now;
          setCount(shown);
        }
        if (shown < full.length) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    timer = window.setTimeout(started, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [full, cps, delay]);

  return { shown: full.slice(0, count), done: count >= full.length };
}

/* ---------------------------------------------------------------------------
   STAGGER
   Reports how many items of a list have arrived. Views use it to bring their
   lines in one after another, which is what makes output read as printed
   rather than pasted.

   Returns the full count immediately under reduced motion.
   --------------------------------------------------------------------------- */
export function useStagger(count, { step = 34, delay = 90, cap = 24 } = {}) {
  const total = Number(count) || 0;
  const [lit, setLit] = useState(() => (prefersReducedMotion() ? total : 0));
  const timers = useRef([]);

  useEffect(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];

    if (prefersReducedMotion()) {
      setLit(total);
      return undefined;
    }

    setLit(0);
    /* Long outputs must not take long to print, so the per item step shrinks
       once a list runs past `cap` items. */
    const effectiveStep = total > cap ? Math.max(8, (step * cap) / total) : step;

    for (let i = 1; i <= total; i += 1) {
      timers.current.push(
        window.setTimeout(() => setLit(i), delay + i * effectiveStep)
      );
    }

    return () => {
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
    };
  }, [total, step, delay, cap]);

  return lit;
}

/* ---------------------------------------------------------------------------
   COUNTER
   Rolls the number inside a string up to its real value. Takes the whole
   label rather than a number, so "1450+" keeps its plus and "9.1" keeps its
   decimal place without the caller taking the string apart.

   Like the typewriter above, this is content substitution and not a
   transition on a layout property, so it stays inside B7. The easing is the
   curve from the base token written out as a function, so the count
   decelerates into place the way everything else on the page does.

   Returns the finished string immediately under reduced motion.
   --------------------------------------------------------------------------- */
export function useCounter(text, { duration = 900, delay = 0 } = {}) {
  const full = String(text ?? "");
  const match = full.match(/\d+(?:\.\d+)?/);
  const token = match ? match[0] : null;
  const target = token === null ? null : Number(token);
  const places = token && token.includes(".") ? token.split(".")[1].length : 0;

  const [value, setValue] = useState(() =>
    target === null || prefersReducedMotion() ? target : 0
  );

  useEffect(() => {
    if (target === null) return undefined;
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }

    let frame = 0;
    let timer = 0;
    setValue(0);

    const started = () => {
      const began = performance.now();
      const tick = (now) => {
        const t = Math.min((now - began) / duration, 1);
        /* ease out quint, the shape of cubic-bezier(0.22, 1, 0.36, 1) */
        setValue(target * (1 - (1 - t) ** 5));
        if (t < 1) frame = requestAnimationFrame(tick);
        else setValue(target);
      };
      frame = requestAnimationFrame(tick);
    };

    timer = window.setTimeout(started, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, duration, delay]);

  if (target === null || value === null) return full;
  return full.replace(token, value.toFixed(places));
}

/* Convenience wrapper: the props a staggered child needs. */
export function stagger(index, lit) {
  return {
    "data-printed": index < lit,
    className: "printed",
  };
}
