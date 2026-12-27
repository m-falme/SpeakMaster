export type Theme = "daylight" | "dark";

export const THEME_KEY = "speakmaster-theme";
export const DEFAULT_THEME: Theme = "daylight";

export function parseTheme(value: string | null | undefined): Theme {
  return value === "dark" ? "dark" : DEFAULT_THEME;
}

export function otherTheme(theme: Theme): Theme {
  return theme === "dark" ? "daylight" : "dark";
}

/** Runs in <head> before the first paint, so a saved theme never flashes. */
export const THEME_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(
  THEME_KEY,
)})==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;
