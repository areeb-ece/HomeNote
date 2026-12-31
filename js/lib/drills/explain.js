// Explaining something in your own words, marked against checkpoints. With a checklist, as in the
// tests, each question is one of its points. Without one, it is an idea from a lesson, and the
// lesson's own words are only shown once the person has had a go.
import { question, explain } from "./contract.js";
import lessons from "../content/lessons.js";
import checklists from "../content/checklists.js";

export const id = "explain";
export const items = () => [];
/** One question for each point of a checklist. */
export const series = (p, _rng, count) => Array.from({ length: count }, (_, point) => ({ ...p, point }));

export function make(p, rng) {
  if (p.checklist) {
    const list = checklists.checklists.find((c) => c.id === p.checklist);
    const { title, task, points, model } = list;
    return question(id, rng, { itemKey: null, wanted: [true], input: { kind: "explain", ask: "point" }, show: { title, task, model, point: points[(p.point ?? 0) % points.length] } });
  }
  const lesson = rng.pick(p.lessons?.length ? lessons.lessons.filter((l) => p.lessons.includes(l.id)) : lessons.lessons);
  return question(id, rng, { itemKey: null, wanted: lesson.facts.map(() => true), idea: lesson.idea, facts: lesson.facts, input: { kind: "explain", ask: "words" }, show: { title: lesson.title } });
}
/** What to compare with, for a person who has written or said theirs. */
export const open = (q) => (q.facts ? { idea: q.idea, points: q.facts } : null);
/** @param given which points were covered: [true, false, …] */
export function grade(q, given) {
  const covered = q.wanted.filter((_, i) => given?.[i] === true).length, right = covered === q.wanted.length;
  return { right, spelling: false, parts: [], explain: explain(id, right ? "right" : "some", { n: covered, of: q.wanted.length }) };
}
