export const themeStorageKey = "kamaTheme";

export type ThemeMode = "light" | "dark";

export const themeInitScript = `(function(){try{var stored=localStorage.getItem("${themeStorageKey}");var dark=stored==="dark"||(stored!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);}catch(e){}})();`;
