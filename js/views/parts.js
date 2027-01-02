// What the parts of a session are called, and the line that opens each.
import { lessonOf, unitOf } from "../lib/session/course.js";
import { itemOf } from "../lib/session/tests.js";

const MAIN = {
  lesson: (b) => lessonOf(b.lesson).title, mixed: () => "Mixed problems", selfTest: () => "Self-test", passTest: () => "Unit test",
  checkpoint: (b) => ({ written: "Mixed test on paper", ear: "Mixed test by ear", again: "Both repaired parts again" })[b.which],
  unitRetest: (b) => `Again, without preparation: ${unitOf(b.unit).name}`, transcribe: () => "Transcribe a song", repair: (b) => `Repair: ${itemOf(b.test).label}`,
};
export const partTitle = (b) => (b.type && MAIN[b.type] ? MAIN[b.type](b) : b.name);
/** Main parts that are marked at the end, and that the length of a day doesn't change. */
export const isTest = (b) => ["passTest", "unitRetest", "checkpoint"].includes(b.type);

const LINES = { ear: (b) => (b.split?.sing ? "Sing first, then listen and answer." : "Listen, then answer."), rhythm: () => "Tap what you see.", main: (b) => ({ mixed: "A bit of everything so far.", selfTest: "Ten questions on the week.", repair: "Only this, until the time is up.", transcribe: "Write down a short song." })[b.type] ?? null, quiz: () => "A bit of everything so far." };
/** One line on what a part asks for, where its name doesn't say. */
export const partLine = (b) => LINES[b.id]?.(b) ?? null;
/** Parts that start with a card. The first part, a test and the short written ones open at once. */
export const hasCard = (b, at) => at > 0 && !isTest(b) && ["ear", "rhythm", "main", "quiz"].includes(b.id);
