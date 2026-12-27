"use client";

import { useLayoutEffect } from "react";
import { otherTheme, parseTheme, THEME_KEY } from "@/lib/theme";

const root = () => document.documentElement;

export function ThemeToggle() {
  // The script in <head> sets the theme first. React's development checks can
  // reset the attribute, so it is applied again before the first paint.
  useLayoutEffect(() => {
    try {
      root().dataset.theme = parseTheme(localStorage.getItem(THEME_KEY));
    } catch {
      // Storage is blocked. The current theme stays.
    }
  }, []);

  function switchTheme() {
    const next = otherTheme(parseTheme(root().dataset.theme));
    root().dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // The theme still changes, but only until the page is closed.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      title="Switch between Daylight and Dark Studio"
      onClick={switchTheme}
    >
      <span className="when-daylight">☀ Daylight</span>
      <span className="when-dark">☾ Dark Studio</span>
    </button>
  );
}
