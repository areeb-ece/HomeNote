import { h } from "../ui.js";

export default {
  id: "settings",
  title: "Settings",
  mount(el) {
    el.append(h("h1", { text: "Settings" }), h("p", { text: "Your instrument, microphone, session length and saved data will be here." }));
  },
};
