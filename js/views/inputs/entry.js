// An answer written one piece at a time. What has been written stands on the felt, over the
// keys that wrote it; the pedal says Check.
import { h } from "../../ui.js";
import { words } from "../../keys.js";
import { answerKey } from "./shared.js";

/**
 * @param {{ count: number, label: string, what: string, commit(list): void, draw?(v): Node|string, head?(i): Node }} o
 *   what: the plural of what is being written, for the line that says some are missing
 */
export function entry(input, { count, label, what, commit, draw = (v) => v, head = null }) {
  const list = [], holder = h("div", { class: "entry", role: "group", "aria-label": label }), err = h("p", { class: "err", role: "alert" });
  const undo = answerKey(input, "Undo", () => box.undo(), { name: "Undo the last one" });
  function update() {
    err.textContent = "";
    const row = words(Array.from({ length: count }, (_, i) => (list[i] === undefined ? "" : draw(list[i]))), { at: list.length < count ? list.length : null });
    row.setAttribute("data-slots", "");
    if (head) [...row.querySelectorAll(":scope > span")].forEach((el, i) => el.prepend(h("small", null, head(i))));
    holder.replaceChildren(row, h("span", { class: "sr-only", role: "status", text: list.length ? "" : "Nothing written yet" }));
    input.changed();
  }
  const box = {
    el: holder, err, list,
    push(value) { if (input.live && list.length < count) { list.push(value); update(); } },
    change(fn) { if (input.live && list.length) { list[list.length - 1] = fn(list[list.length - 1]); update(); } },
    undo() { if (input.live && list.length) { list.pop(); update(); } },
    check() {
      const left = count - list.length;
      if (left) { err.textContent = list.length ? `${left} more ${left === 1 ? what.replace(/s$/, "") : what} to write.` : `Write the ${count === 1 ? what.replace(/s$/, "") : what} first.`; return; }
      commit([...list]);
    },
    /** Backspace takes the last one back. Enter is the pedal's. */
    key(e) { if (e.key !== "Backspace") return false; box.undo(); return true; },
  };
  box.undoKey = undo;
  input.pedal = { label: "Check", go: true, run: box.check };
  update();
  return box;
}
