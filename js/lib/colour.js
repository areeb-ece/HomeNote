// Colour maths on "#rrggbb" strings: contrast, and the mix that CSS does. Pure, so the
// theme tests and any drawing code share one definition.

/** "#rrggbb" → [r, g, b] in 0–1 (sRGB, gamma-encoded). */
export const parseHex = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** [r, g, b] in 0–1 → "#RRGGBB" (clamped, rounded). */
export const toHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** WCAG relative luminance. */
export const luminance = (hex) => parseHex(hex).reduce((n, c, k) => n + toLinear(c) * [0.2126, 0.7152, 0.0722][k], 0);
/** WCAG contrast ratio, 1 to 21. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** What CSS color-mix(in srgb, a share%, b) gives for two opaque colours; share is 0 to 1. */
export function mixSrgb(a, b, share) {
  const y = parseHex(b);
  return toHex(parseHex(a).map((v, i) => v * share + y[i] * (1 - share)));
}
