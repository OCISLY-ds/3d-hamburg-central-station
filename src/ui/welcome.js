import { language, setLanguage, t } from "./language.js";

const github = "https://github.com/yanik-recke/3d-hamburg-central-station";
const messages = {
  de: [
    "Dies ist ein erkundbares 3D-Modell des Hamburger Hauptbahnhofs. Das Modell ist nicht 100% detailgetreu. Ich freue mich über jede und jeden, die oder der sich beteiligen möchte. Der Code (inkl. Modell) ist auf ",
    "GitHub",
    " verfügbar.",
  ],
  en: [
    "This is an explorable 3D model of Hamburg Central Station. The model is not 100% accurate in every detail. I welcome anyone who would like to contribute. The code (incl. model) is available on ",
    "GitHub",
    ".",
  ],
};
export function welcome(refresh, closeSettings) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("welcome"),
    text = $("welcomeText"),
    advance = $("advance");
  const [shown, rest] = text.children;
  const before = document.createTextNode(""),
    link = document.createElement("a"),
    after = document.createTextNode("");
  link.href = github;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  shown.replaceChildren(before, link, after);
  let frame;
  function reveal(n) {
    const [head, linkText, tail] = messages[language];
    const message = head + linkText + tail;
    const end = n ?? message.length;
    before.data = head.slice(0, end);
    const linkPart = linkText.slice(0, Math.max(0, end - head.length));
    link.textContent = linkPart;
    link.hidden = !linkPart;
    after.data = tail.slice(
      0,
      Math.max(0, end - head.length - linkText.length),
    );
    rest.textContent = message.slice(end);
    const label = rest.textContent ? t("Show all") : t("Explore") + " ▶";
    if (advance.textContent !== label) advance.textContent = label;
  }
  function type() {
    cancelAnimationFrame(frame);
    text.setAttribute("aria-label", messages[language].join(""));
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
    if (e.target.closest("#welcomeLanguage, a")) return;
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
