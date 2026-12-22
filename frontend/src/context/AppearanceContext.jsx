import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DARK_THEMES,
  DEFAULT_PREFERENCES,
  LEGACY_THEME_MIGRATIONS,
  LIGHT_THEMES,
} from "./appearanceConfig";
import AppearanceContext from "./appearanceContext";

const STORAGE_PREFIX = "hms-appearance:v1:";
const ANONYMOUS_SESSION_KEY = "hms-appearance-session";
const CHART_PALETTES = {
  light: ["#2563eb", "#15803d", "#c2410c", "#7e22ce", "#be123c", "#0f766e"],
  dark: ["#60a5fa", "#4ade80", "#fb923c", "#c084fc", "#fb7185", "#2dd4bf"],
};

function readIdentity(storage) {
  if (!storage) return null;

  const identityKeys = ["hmsUser", "hms_user", "currentUser", "userData", "user", "authUser"];
  for (const key of identityKeys) {
    const value = storage.getItem(key);
    if (!value) continue;
    try {
      const parsed = JSON.parse(value);
      const user = parsed?.data ?? parsed?.user ?? parsed;
      const id = user?.user_id ?? user?.id ?? user?.sub ?? user?.email;
      if (typeof id === "string" || typeof id === "number") return String(id);
    } catch {
      continue;
    }
  }

  const tokenKeys = ["Logintoken", "token", "authToken", "accessToken", "hmsToken"];
  for (const key of tokenKeys) {
    const token = storage.getItem(key);
    if (!token) continue;
    const payload = token.split(".")[1];
    if (!payload) continue;
    try {
      const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
      const decoded = JSON.parse(window.atob(normalized));
      const id = decoded?.user_id ?? decoded?.id ?? decoded?.sub ?? decoded?.email;
      if (typeof id === "string" || typeof id === "number") return String(id);
    } catch {
      continue;
    }
  }

  return null;
}

function getPreferenceScope() {
  const storages = [window.localStorage, window.sessionStorage];
  for (const storage of storages) {
    const identity = readIdentity(storage);
    if (identity) return `user:${identity}`;
  }

  let sessionId = window.sessionStorage.getItem(ANONYMOUS_SESSION_KEY);
  if (!sessionId) {
    sessionId = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.sessionStorage.setItem(ANONYMOUS_SESSION_KEY, sessionId);
  }
  return `session:${sessionId}`;
}

function loadPreferences(scope) {
  const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${scope}`);
  if (!saved) return DEFAULT_PREFERENCES;

  try {
    const parsed = JSON.parse(saved);
    const legacyTheme = LEGACY_THEME_MIGRATIONS[parsed.theme];
    const activeMode = ["light", "dark"].includes(parsed.activeMode)
      ? parsed.activeMode
      : legacyTheme?.mode ?? DEFAULT_PREFERENCES.activeMode;
    const selectedLightTheme = LIGHT_THEMES.some(({ id }) => id === parsed.selectedLightTheme)
      ? parsed.selectedLightTheme
      : legacyTheme?.mode === "light" ? legacyTheme.theme : DEFAULT_PREFERENCES.selectedLightTheme;
    const selectedDarkTheme = DARK_THEMES.some(({ id }) => id === parsed.selectedDarkTheme)
      ? parsed.selectedDarkTheme
      : legacyTheme?.mode === "dark" ? legacyTheme.theme : DEFAULT_PREFERENCES.selectedDarkTheme;
    const fontSize = ["small", "medium", "large"].includes(parsed.fontSize) ? parsed.fontSize : DEFAULT_PREFERENCES.fontSize;
    const sidebar = ["expanded", "collapsed"].includes(parsed.sidebar) ? parsed.sidebar : DEFAULT_PREFERENCES.sidebar;
    const layout = ["compact", "comfortable"].includes(parsed.layout) ? parsed.layout : DEFAULT_PREFERENCES.layout;
    const cardStyle = ["elevated", "bordered", "flat"].includes(parsed.cardStyle) ? parsed.cardStyle : DEFAULT_PREFERENCES.cardStyle;
    const radius = Number.isFinite(Number(parsed.radius)) ? Math.min(20, Math.max(0, Number(parsed.radius))) : DEFAULT_PREFERENCES.radius;
    return { activeMode, selectedLightTheme, selectedDarkTheme, fontSize, sidebar, layout, radius, cardStyle };
  } catch (error) {
    console.error("Could not read saved HMS appearance preferences:", error);
    return DEFAULT_PREFERENCES;
  }
}

export function AppearanceProvider({ children }) {
  const [scope, setScope] = useState(() => getPreferenceScope());
  const [preferences, setPreferences] = useState(() => loadPreferences(scope));

  useEffect(() => {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${scope}`, JSON.stringify(preferences));
    } catch (error) {
      console.error("Could not save HMS appearance preferences:", error);
    }
  }, [preferences, scope]);

  useEffect(() => {
    const refreshIdentity = () => {
      const nextScope = getPreferenceScope();
      if (nextScope !== scope) {
        setPreferences(loadPreferences(nextScope));
        setScope(nextScope);
      }
    };
    window.addEventListener("storage", refreshIdentity);
    window.addEventListener("focus", refreshIdentity);
    window.addEventListener("hms:identity-changed", refreshIdentity);
    return () => {
      window.removeEventListener("storage", refreshIdentity);
      window.removeEventListener("focus", refreshIdentity);
      window.removeEventListener("hms:identity-changed", refreshIdentity);
    };
  }, [scope]);

  useEffect(() => {
    const root = document.documentElement;
    const themeCollection = preferences.activeMode === "dark" ? DARK_THEMES : LIGHT_THEMES;
    const activeThemeId = preferences.activeMode === "dark"
      ? preferences.selectedDarkTheme
      : preferences.selectedLightTheme;
    const theme = themeCollection.find(({ id }) => id === activeThemeId) ?? themeCollection[0];
    root.dataset.hmsTheme = theme.id;
    root.dataset.hmsMode = preferences.activeMode;
    root.dataset.hmsFontSize = preferences.fontSize;
    root.dataset.hmsSidebar = preferences.sidebar;
    root.dataset.hmsLayout = preferences.layout;
    root.dataset.hmsCardStyle = preferences.cardStyle;
    root.style.setProperty("--hms-primary", theme.primary);
    root.style.setProperty("--hms-primary-hover", theme.hover);
    root.style.setProperty("--hms-primary-swatch", theme.swatch);
    root.style.setProperty("--hms-surface", theme.surface);
    root.style.setProperty("--hms-raised", theme.raised);
    root.style.setProperty("--hms-background", theme.background);
    root.style.setProperty("--hms-text", theme.text);
    root.style.setProperty("--hms-muted", theme.muted);
    root.style.setProperty("--hms-border", theme.border);
    root.style.setProperty("--hms-on-primary", theme.onPrimary);
    root.style.setProperty("--hms-shadow", theme.shadow);
    root.style.setProperty("--hms-chart", theme.chart);
    root.style.setProperty("--hms-chart-grid", theme.grid);
    CHART_PALETTES[preferences.activeMode].forEach((color, index) => {
      root.style.setProperty(`--hms-chart-${index + 1}`, color);
    });
    root.style.setProperty("--hms-radius", `${preferences.radius}px`);
    root.style.setProperty("--hms-font-scale", preferences.fontSize === "small" ? "0.92" : preferences.fontSize === "large" ? "1.08" : "1");
    root.style.setProperty("--hms-layout-gap", preferences.layout === "compact" ? "0.72" : "1");
    root.style.colorScheme = theme.dark ? "dark" : "light";
  }, [preferences]);

  const updatePreference = useCallback((key, value) => {
    const nextScope = getPreferenceScope();
    if (nextScope !== scope) {
      setScope(nextScope);
      setPreferences({ ...loadPreferences(nextScope), [key]: value });
      return;
    }
    setPreferences((current) => ({ ...current, [key]: value }));
  }, [scope]);

  const resetThemePreferences = useCallback(() => {
    updatePreference("activeMode", DEFAULT_PREFERENCES.activeMode);
    updatePreference("selectedLightTheme", DEFAULT_PREFERENCES.selectedLightTheme);
    updatePreference("selectedDarkTheme", DEFAULT_PREFERENCES.selectedDarkTheme);
  }, [updatePreference]);

  const themeCollection = preferences.activeMode === "dark" ? DARK_THEMES : LIGHT_THEMES;
  const activeThemeId = preferences.activeMode === "dark"
    ? preferences.selectedDarkTheme
    : preferences.selectedLightTheme;
  const activeTheme = themeCollection.find(({ id }) => id === activeThemeId) ?? themeCollection[0];

  const value = useMemo(() => ({
    preferences,
    updatePreference,
    resetThemePreferences,
    activeTheme,
    accountScoped: scope.startsWith("user:"),
  }), [preferences, updatePreference, resetThemePreferences, activeTheme, scope]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
