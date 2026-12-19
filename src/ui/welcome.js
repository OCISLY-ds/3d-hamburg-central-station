import { language, setLanguage, t } from "./language.js";

const messages = {
  de: "Dies ist ein erkundbares 3D-Modell des Hamburger Hauptbahnhofs. An dem Modell wird noch aktiv gearbeitet und es ist nicht komplett detailgetreu. Wir freuen uns über jede und jeden, die oder der sich beteiligen möchte. Das gesamte Modell sowie der Code sind auf GitHub verfügbar.",
  en: "This is an explorable 3D model of Hamburg Central Station. The model is still being actively worked on and is not accurate in every detail. We welcome anyone who would like to contribute. The entire model and its source code are available on GitHub.",
};
export function welcome(refresh, closeSettings) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("welcome"),
    text = $("welcomeText"),
    advance = $("advance");
  const [shown, rest] = text.children;
  let frame;
  function reveal(n = messages[language].length) {
    const message = messages[language];
    shown.textContent = message.slice(0, n);
    rest.textContent = message.slice(n);
    const label = rest.textContent ? t("Show all") : t("Explore") + " ▶";
    if (advance.textContent !== label) advance.textContent = label;
  }
  function type() {
    cancelAnimationFrame(frame);
    text.setAttribute("aria-label", messages[language]);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal();
    const start = performance.now();
    function tick(now) {
      reveal(1 + Math.floor(Math.max(0, now - start) / 25));
      if (rest.textContent) frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  function open() {
    type();
    dialog.showModal();
    try {
      localStorage.setItem("hbf.welcome", "seen");
    } catch {}
  }
  function labels() {
    const target = language === "de" ? "English" : "Deutsch";
    $("language").textContent = target;
    $("welcomeLanguage").textContent =
      (language === "de" ? "🇬🇧 " : "🇩🇪 ") + target;
  }
  function toggle() {
    setLanguage(language === "de" ? "en" : "de");
    labels();
    refresh();
    if (dialog.open) type();
  }
  labels();
  $("welcomeLanguage").onclick = toggle;
  $("language").onclick = toggle;
  $("showWelcome").onclick = () => {
    closeSettings();
    open();
  };
  dialog.onclick = (e) => {
    if (e.target.closest("#welcomeLanguage")) return;
    if (rest.textContent) {
      cancelAnimationFrame(frame);
      reveal();
    } else dialog.close();
  };
  dialog.onclose = () => cancelAnimationFrame(frame);
  window.addEventListener("hashchange", () => dialog.close());
  let seen = false;
  try {
    seen = localStorage.getItem("hbf.welcome") === "seen";
  } catch {}
  if (!seen && !location.hash) requestAnimationFrame(open);
}
