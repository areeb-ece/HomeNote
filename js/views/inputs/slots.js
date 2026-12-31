// A row of boxes that fill left to right, with Undo and Check under them.
import { h, block, noteText, plainMusic } from "../../ui.js";
import { button, markOn, srOnly } from "./shared.js";

export const show = (text) => noteText(plainMusic(text));

/**
 * count boxes, all empty. .fill(list) shows what has been entered.
 * draw(value) draws one; head(i) is a caption that stays in box i; wrap puts a long row in fours.
 */
export function slotRow(count, label, { draw = show, head = null, wrap = false } = {}) {
  const boxes = Array.from({ length: count }, () => h("li", { class: "input-slot" }));
  const el = h("ol", { class: "input-slots", "aria-label": label, "data-wrap": wrap && count > 5, vars: { "--n": String(wrap && count > 5 ? 4 : count) } }, boxes);
  const put = (box, i, child) => box.replaceChildren(...(head ? [head(i), child] : [child]));
  el.fill = (list) => boxes.forEach((box, i) => {
    put(box, i, list[i] == null ? srOnly("empty") : draw(list[i]));
    box.toggleAttribute("data-filled", list[i] != null);
    box.toggleAttribute("data-next", i === list.length);
  });
  /** marks[i]: { right, given, wanted }. The right one is written under a wrong one. */
  el.mark = (marks) => marks.forEach((m, i) => {
    const box = boxes[i];
    box.removeAttribute("data-next");
    put(box, i, m.given == null ? srOnly("nothing") : draw(m.given));
    markOn(box, m.right);
    if (!m.right) box.append(h("span", { class: "input-was" }, srOnly("was "), draw(m.wanted)));
  });
  el.fill([]);
  return el;
}

/**
 * Entry into count boxes: push, undo, check. commit(list) is called by Check when all are
 * full. change(last) replaces the newest entry.
 */
export function entry(input, count, label, commit, look) {
  const list = [], row = slotRow(count, label, look);
  const undo = button("Undo", () => { list.pop(); update(); });
  const check = button("Check", () => { if (list.length === count) commit([...list]); }, { cls: "sd-btn sd-primary" });
  function update() {
    row.fill(list);
    block(undo, list.length ? "" : "Nothing to undo");
    block(check, list.length === count ? "" : "Fill every box first");
  }
  update();
  return {
    row,
    actions: h("div", { class: "actions input-actions" }, undo, check),
    list,
    push(value) { if (list.length < count) { list.push(value); update(); } },
    change(fn) { if (list.length) { list[list.length - 1] = fn(list[list.length - 1]); update(); } },
    clear() { list.length = 0; update(); },
    /** Backspace and Enter. Enter on some other button or link is left to it. */
    key(e) {
      if (e.key === "Backspace") { undo.click(); return true; }
      if (e.key !== "Enter" || list.length < count) return false;
      const other = e.target.closest?.("button, a[href], summary");
      if (other && (other === undo || !input.el.contains(other))) return false;
      check.click();
      return true;
    },
  };
}
