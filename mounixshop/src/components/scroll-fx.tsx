
"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Scroll-reactive backgrounds: generated hero/category images drift with
 * parallax scrub, sections reveal on entry. Respects reduced motion.
 */
export function ScrollFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const speed = Number(el.dataset.parallax ?? 12);
        gsap.fromTo(el, { yPercent: -speed / 2 }, {
          yPercent: speed / 2, ease: "none",
          scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 28, autoAlpha: 0, duration: 0.7, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });
      const hero = document.querySelector<HTMLElement>("[data-hero-timeline]");
      if (hero) {
        gsap.timeline({ defaults: { ease: "power3.out" } })
          .from(hero.querySelectorAll("[data-hero-item]"), { y: 36, autoAlpha: 0, duration: 0.8, stagger: 0.12 });
      }
    });
    return () => ctx.revert();
  }, []);
  return null;
}
