/** Motion tokens. Interface animation stays within 150–400 ms. */
export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  spring: { type: "spring", stiffness: 380, damping: 30, mass: 0.8 } as const,
  soft: { type: "spring", stiffness: 160, damping: 22 } as const,
};

export const dur = { fast: 0.15, base: 0.25, slow: 0.4 };

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: dur.slow, ease: ease.out } },
};

export const stagger = (each = 0.06, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: delay } },
});
