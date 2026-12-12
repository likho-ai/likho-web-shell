/**
 * The home page's motion, with GSAP. Everything is on the page and readable without it: the
 * animations only start from there, and only for people whose system does not ask for less motion
 * (and never where matchMedia is missing, as in tests).
 *
 * Mark elements with classes:
 *   m-rise   fades in and rises, one after another
 *   m-count  counts up to the number it shows
 *   m-float  floats gently, for ever
 *   m-step   appears when scrolled into view
 */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TextPlugin } from 'gsap/TextPlugin';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP, TextPlugin);

// ScrollTrigger reads matchMedia as soon as it is registered, so it is registered only where
// motion plays.
let scrolling = false;
function withScrollTrigger() {
  if (!scrolling) gsap.registerPlugin(ScrollTrigger);
  scrolling = true;
}

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

/** True where motion may play: a browser with matchMedia that does not ask for reduced motion. */
export function motionAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(MOTION_OK).matches
  );
}

/** Counts an element's number up from 0, keeping its decimals; the text ends exactly as it was. */
function countUp(el: HTMLElement) {
  const text = el.textContent ?? '';
  const value = Number(text.replace(/[^\d.]/g, ''));
  if (!text || !Number.isFinite(value) || value === 0 || el.dataset.counted === text) return;
  el.dataset.counted = text;
  const decimals = text.includes('.') ? text.split('.')[1]!.replace(/\D/g, '').length : 0;
  const suffix = text.replace(/^[\d.,]+/, '');
  const state = { n: 0 };
  gsap.to(state, {
    n: value,
    duration: 1.1,
    ease: 'power2.out',
    onUpdate: () => {
      el.textContent = state.n.toFixed(decimals) + suffix;
    },
    onComplete: () => {
      el.textContent = text;
    },
  });
}

/**
 * Plays the home page's motion inside `scope`. `numbersKey` changes when the numbers arrive, so
 * they count up once they are there.
 */
export function useHomeMotion(scope: RefObject<HTMLElement | null>, numbersKey = '') {
  useGSAP(
    () => {
      if (!motionAllowed()) return;
      withScrollTrigger();
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('.m-rise', { y: 24, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 });
        gsap.to('.m-float', { y: -10, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.utils.toArray<HTMLElement>('.m-step').forEach((el, i) => {
          gsap.from(el, {
            y: 32,
            autoAlpha: 0,
            duration: 0.7,
            ease: 'power3.out',
            delay: (i % 2) * 0.08,
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope },
  );

  useGSAP(
    () => {
      if (!motionAllowed() || !numbersKey) return;
      gsap.utils.toArray<HTMLElement>('.m-count').forEach(countUp);
    },
    { scope, dependencies: [numbersKey] },
  );
}

export { gsap };
