// The Sketchpad: the sketches by week, a way to start one, and the project notes. One sketch
// is edited in sketch-editor.js.
import { h } from "../ui.js";
import { p, rows } from "../keys.js";
import { newSketch } from "../lib/sketch.js";
import { mountEditor } from "./sketch-editor.js";

function list(screen, ctx) {
  const { saved } = ctx.store.state;
  const sketches = saved.pieces.filter((x) => x.kind === "sketch"), notes = saved.pieces.filter((x) => x.kind === "notes");
  function add() {
    const { pieces } = ctx.store.state.saved, names = new Set(pieces.map((x) => x.title));
    let n = sketches.length + 1;
    while (names.has(`Sketch ${n}`)) n++;
    const id = `s${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
    const piece = newSketch({ week: saved.position.week, id, title: `Sketch ${n}`, at: Date.now(), sound: saved.settings.instrument === "guitar" ? "guitar" : "keys" });
    ctx.store.patch("saved", { pieces: [...pieces, piece] });
    ctx.go("sketch", { id });
  }
  const weeks = [...new Set([...sketches, ...notes].map((x) => x.week))].sort((a, b) => b - a);
  const row = (x) => ({ label: h("span", { text: x.title }), note: `${x.key} ${x.mode}, ${x.meter}`, href: `#/sketch/${encodeURIComponent(x.id)}` });
  screen.show({
    top: [ctx.nav("song")], keys: [], pedal: { label: "New sketch", go: true, run: add },
    stage: h("div", { class: weeks.length ? "pad" : "pad say" }, h("h1", { text: "Sketchpad" }), weeks.length ? null : p("Write a riff, a loop or a tune over chords, and hear it."),
      weeks.map((week) => {
        const mine = sketches.filter((x) => x.week === week).sort((a, b) => b.at - a.at);
        return h("section", null, h("h2", { text: `Week ${week}` }), mine.length ? rows(mine.map(row), { close: true, two: true }) : null, notes.filter((n) => n.week === week).map((n) => h("p", { class: "p own-text", text: n.text })));
      })),
  });
}

export default {
  id: "sketch",
  title: "Sketchpad",
  mount(screen, ctx) {
    if (ctx.params?.id) return mountEditor(screen, ctx, ctx.params.id);
    list(screen, ctx);
    return () => {};
  },
};
