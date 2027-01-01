// The Sketchpad: the sketches by week, a way to start one, and the project notes. One sketch
// is edited in sketch-editor.js.
import { h, noteText, plainMusic } from "../ui.js";
import { newSketch } from "../lib/sketch.js";
import { mountEditor } from "./sketch-editor.js";

function list(el, ctx) {
  const { saved } = ctx.store.state;
  const sketches = saved.pieces.filter((p) => p.kind === "sketch"), notes = saved.pieces.filter((p) => p.kind === "notes");
  const add = h("button", { type: "button", class: "sd-btn sd-primary", text: "New sketch" });
  add.addEventListener("click", () => {
    const pieces = ctx.store.state.saved.pieces, names = new Set(pieces.map((p) => p.title));
    let n = sketches.length + 1;
    while (names.has(`Sketch ${n}`)) n++;
    const id = `s${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
    const piece = newSketch({ week: saved.position.week, id, title: `Sketch ${n}`, at: Date.now(), sound: saved.settings.instrument === "guitar" ? "guitar" : "keys" });
    ctx.store.patch("saved", { pieces: [...pieces, piece] });
    ctx.go("sketch", { id });
  });
  const weeks = [...new Set([...sketches, ...notes].map((p) => p.week))].sort((a, b) => b - a);
  const row = (p) => h("li", null, h("a", { class: "sd-btn sk-item", href: `#/sketch/${encodeURIComponent(p.id)}` },
    h("b", { text: p.title }), h("span", null, noteText(plainMusic(`${p.key} ${p.mode}, ${p.meter}, ${p.bars} ${p.bars === 1 ? "bar" : "bars"}`)))));
  el.append(h("h1", { text: "Sketchpad" }), h("p", { text: "Write a riff, a loop or a tune over chords, and hear it." }), h("div", { class: "actions" }, add),
    ...weeks.flatMap((week) => {
      const mine = sketches.filter((p) => p.week === week).sort((a, b) => b.at - a.at);
      return [
        mine.length ? [h("h2", { text: `Week ${week}` }), h("ul", { class: "sk-list" }, mine.map(row))] : null,
        notes.filter((n) => n.week === week).map((n) => [h("h2", { text: `Week ${n.week} project` }), h("p", { class: "own-text", text: n.text })]),
      ];
    }).flat(2).filter(Boolean));
}

export default {
  id: "sketch",
  title: "Sketchpad",
  mount(el, ctx) {
    if (ctx.params?.id) return mountEditor(el, ctx, ctx.params.id);
    list(el, ctx);
    return () => {};
  },
};
