// Match useDarkMode before the toolbar popup's first paint.
{
  const theme = localStorage.getItem("theme");
  const dark = theme
    ? theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
}
