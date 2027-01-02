/* Light or dark, before the first paint. Runs in <head>, so it is a plain script.
   Every site on this address shares one saved setting, "design.settings". Only its theme
   field is ours to write, as "light" or "dark"; with nothing chosen the system decides. */
(function () {
  var KEY = "design.settings", OLD = "homenote.theme", root = document.documentElement;
  // Themes some of the sites still have, by the background each one has.
  var NAMED = { ink: "light", sepia: "light", "solar-light": "light", rose: "light", void: "dark", console: "dark", amber: "dark", arctic: "dark", ocean: "dark", forest: "dark", retro: "dark", "solar-dark": "dark", synthwave: "dark", light: "light", dark: "dark" };
  function saved() {
    try { var all = JSON.parse(localStorage.getItem(KEY)); return all && typeof all === "object" && !Array.isArray(all) ? all : null; } catch (e) { return null; }
  }
  /** "light", "dark", or null when the system decides. */
  function chosen() {
    var all = saved(), name = all && all.theme, old = null;
    if (typeof name === "string") return Object.prototype.hasOwnProperty.call(NAMED, name) ? NAMED[name] : null;
    try { old = localStorage.getItem(OLD); } catch (e) { /* no storage */ }
    return old === "light" || old === "dark" ? old : null;
  }
  function apply(theme) {
    if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
  }
  apply(chosen());
  window.HomeNoteTheme = {
    read: chosen,
    apply: apply,
    /** Says so even when it can't be kept: then it lasts for this visit. */
    choose: function (theme) {
      var all = saved() || {};
      apply(theme);
      all.theme = theme;
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* this visit only */ }
    },
  };
})();
