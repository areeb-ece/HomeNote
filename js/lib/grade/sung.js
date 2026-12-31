// Whether a sung or played note was the one asked for, in any octave.
import { cents, hz } from "../note.js";
import rules from "../content/rules.js";

const { withinCents, holdMs } = rules.coldCheck;

/** Cents from the nearest octave of `note` (a name, with or without an octave), -600 to 600. */
export function centsFrom(note, heard) {
  const off = cents(hz(/\d$/.test(note) ? note : note + "4"), heard);
  return off - 1200 * Math.round(off / 1200);
}
/** @param given { hz, ms }, { cents } typed from a tuner, or { self } */
export function sung(note, given) {
  if (given?.self) return { right: given.self === "matched", cents: null };
  if (typeof given?.cents === "number") return { right: Math.abs(given.cents) <= withinCents, cents: given.cents };
  if (!given?.hz) return { right: false, cents: null };
  const off = Math.round(centsFrom(note, given.hz));
  return { right: Math.abs(off) <= withinCents && given.ms >= holdMs, cents: off };
}
