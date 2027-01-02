// One of the five groups of Practice: its drills, with the week each opens.
import { h } from "../ui.js";
import { rows } from "../keys.js";
import { drillsIn, GROUPS, opensIn, reached } from "../lib/session/practice.js";

export default {
  id: "drills",
  title: "Practice",
  mount(screen, ctx) {
    const { saved } = ctx.store.state, group = GROUPS.find(([id]) => id === ctx.params.group);
    if (!group) { ctx.go("practice"); return; }
    const when = (id) => { const week = opensIn(id, saved); return week ? `From week ${week}` : "Later this week"; };
    screen.show({
      top: [ctx.nav("practice")], keys: [], pedal: { label: "Back to Practice", run: () => ctx.go("practice") },
      stage: h("div", { class: "pad" }, h("h1", { text: group[1] }), rows(drillsIn(group[0]).map((d) => ({ label: d.name, href: `#/practice/${d.id}`, note: reached(d.id, saved) ? null : when(d.id) })), { two: true })),
    });
  },
};
