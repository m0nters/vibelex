// Let the lightweight HTML finish loading so Chrome can open the toolbar
// popup without waiting for React, the screens, or the translation runtime.
window.addEventListener("load", () => void import("./main"), { once: true });
