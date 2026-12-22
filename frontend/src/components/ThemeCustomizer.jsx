import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Check, ChevronDown, Moon, Palette, RotateCcw, Settings2, Sun, UsersRound, X } from "lucide-react";
import { DARK_THEMES, LIGHT_THEMES } from "../context/appearanceConfig";
import { useAppearance } from "../context/useAppearance";

const SelectControl = ({ label, value, options, onChange }) => (
  <label className="hms-custom-select">
    <span>{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([optionValue, optionLabel]) => (
        <option key={optionValue} value={optionValue}>{optionLabel}</option>
      ))}
    </select>
  </label>
);

export default function ThemeCustomizer() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [section, setSection] = useState(() => (
    location.pathname === "/analytics" ? "charts" : location.pathname === "/members" ? "members" : "appearance"
  ));
  const {
    preferences,
    updatePreference,
    resetThemePreferences,
    activeTheme,
    accountScoped,
  } = useAppearance();
  const themes = preferences.activeMode === "dark" ? DARK_THEMES : LIGHT_THEMES;
  const selectedTheme = preferences.activeMode === "dark"
    ? preferences.selectedDarkTheme
    : preferences.selectedLightTheme;
  const sectionDetails = {
    appearance: { title: "Appearance", description: "Personalize your HMS workspace", icon: Palette },
    charts: { title: "Charts & Numbers", description: "Explore hospital analytics", icon: BarChart3 },
    members: { title: "Members", description: "Manage hospital members", icon: UsersRound },
  };
  const ActiveSectionIcon = sectionDetails[section].icon;

  function selectSection(nextSection) {
    setSection(nextSection);
    if (nextSection === "appearance") return;
    const path = nextSection === "charts" ? "/analytics" : "/members";
    setOpen(false);
    if (location.pathname !== path) navigate(path);
  }

  useEffect(() => {
    const closeSettings = () => setOpen(false);
    window.addEventListener("hms:close-settings", closeSettings);
    return () => window.removeEventListener("hms:close-settings", closeSettings);
  }, []);

  return (
    <div className="hms-customizer-root">
      <button
        className="hms-customizer-launcher"
        type="button"
        onClick={() => {
          window.dispatchEvent(new Event("hms:close-chat"));
          setOpen((current) => !current);
        }}
        aria-label={open ? "Close settings" : "Settings"}
        aria-expanded={open}
        title="Settings"
      >
        <Settings2 size={18} />
        <span className="hms-customizer-label">Settings</span>
      </button>
      {open && (
        <section className="hms-customizer-panel" aria-label="HMS settings">
          <header className="hms-customizer-heading">
            <div className="hms-customizer-title">
              <span className="hms-customizer-icon"><ActiveSectionIcon size={17} /></span>
              <span><strong>Settings</strong><small>{sectionDetails[section].description}</small></span>
            </div>
            <button type="button" className="hms-icon-button" onClick={() => setOpen(false)} aria-label="Close settings">
              <X size={18} />
            </button>
          </header>

          <nav className="hms-settings-navigation" role="tablist" aria-label="Settings sections">
            {[
              { id: "appearance", label: "Appearance", icon: Palette },
              { id: "charts", label: "Charts & Numbers", icon: BarChart3 },
              { id: "members", label: "Members", icon: UsersRound },
            ].map(({ id, label, icon: Icon }) => (
              <button
                className={`hms-settings-navigation-item${section === id ? " is-active" : ""}`}
                key={id}
                type="button"
                role="tab"
                aria-selected={section === id}
                onClick={() => selectSection(id)}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {section === "appearance" ? (
            <div className="hms-customizer-content">
              <div className="hms-setting-section">
                <div className="hms-setting-label">
                  <span><strong>Choose a mode</strong><small>Theme selections are kept separately</small></span>
                </div>
                <div className="hms-mode-options" role="group" aria-label="Theme mode">
                  {[
                    { id: "light", name: "Light Mode", icon: Sun, theme: LIGHT_THEMES.find(({ id }) => id === preferences.selectedLightTheme) },
                    { id: "dark", name: "Dark Mode", icon: Moon, theme: DARK_THEMES.find(({ id }) => id === preferences.selectedDarkTheme) },
                  ].map(({ id, name, icon: Icon, theme }) => (
                    <button
                      className={`hms-mode-option${preferences.activeMode === id ? " is-selected" : ""}`}
                      key={id}
                      type="button"
                      onClick={() => updatePreference("activeMode", id)}
                      aria-pressed={preferences.activeMode === id}
                    >
                      <span className="hms-mode-option-heading"><Icon size={17} /><strong>{name}</strong>{preferences.activeMode === id && <Check size={15} />}</span>
                      <span className="hms-mode-preview" style={{ "--mode-bg": theme.background, "--mode-surface": theme.surface, "--mode-primary": theme.primary }}>
                        <i /><i /><i />
                      </span>
                      <small>{theme.name}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="hms-setting-section hms-color-section">
                <div className="hms-setting-label">
                  <span><strong>{preferences.activeMode === "dark" ? "Dark colour themes" : "Light colour themes"}</strong><small>Currently applying {activeTheme.name}</small></span>
                  <span>{themes.length} themes</span>
                </div>
                <div className="hms-theme-grid">
                  {themes.map((theme) => (
                    <button
                      className={`hms-theme-option${selectedTheme === theme.id ? " is-selected" : ""}`}
                      key={theme.id}
                      type="button"
                      onClick={() => updatePreference(preferences.activeMode === "dark" ? "selectedDarkTheme" : "selectedLightTheme", theme.id)}
                      aria-pressed={selectedTheme === theme.id}
                      aria-label={`Apply ${theme.name} ${preferences.activeMode} theme`}
                      title={theme.name}
                    >
                      <span
                        className="hms-theme-preview"
                        style={{
                          "--theme-preview-bg": theme.background,
                          "--theme-preview-surface": theme.surface,
                          "--theme-preview-raised": theme.raised,
                          "--theme-preview-primary": theme.primary,
                          "--theme-preview-border": theme.border,
                        }}
                        aria-hidden="true"
                      >
                        <i /><i /><i />
                        {selectedTheme === theme.id && <span><Check size={12} /></span>}
                      </span>
                      <span className="hms-theme-option-name">{theme.name}</span>
                    </button>
                  ))}
                </div>
                <button className="hms-reset-themes" type="button" onClick={resetThemePreferences}>
                  <RotateCcw size={14} /> Reset themes
                </button>
              </div>

              <div className="hms-setting-grid">
                <SelectControl label="Font size" value={preferences.fontSize} options={[["small", "Small"], ["medium", "Medium"], ["large", "Large"]]} onChange={(value) => updatePreference("fontSize", value)} />
                <SelectControl label="Sidebar" value={preferences.sidebar} options={[["expanded", "Expanded"], ["collapsed", "Collapsed"]]} onChange={(value) => updatePreference("sidebar", value)} />
                <SelectControl label="Layout" value={preferences.layout} options={[["comfortable", "Comfortable"], ["compact", "Compact"]]} onChange={(value) => updatePreference("layout", value)} />
                <SelectControl label="Card appearance" value={preferences.cardStyle} options={[["elevated", "Elevated"], ["bordered", "Bordered"], ["flat", "Flat"]]} onChange={(value) => updatePreference("cardStyle", value)} />
              </div>

              <label className="hms-radius-control">
                <span><strong>Border radius</strong><output>{preferences.radius}px</output></span>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={preferences.radius}
                  onChange={(event) => updatePreference("radius", Number(event.target.value))}
                  aria-label="Border radius"
                />
              </label>
              <p className="hms-preference-note">
                {accountScoped ? "Saved for your account on this device." : "Saved for this browser session on this device."}
                {" "}Preferences are not synced between devices.
              </p>
            </div>
          ) : (
            <div className="hms-settings-section-message" role="status">
              <span>{section === "charts" ? <BarChart3 size={19} /> : <UsersRound size={19} />}</span>
              <strong>{sectionDetails[section].title}</strong>
              <p>The {sectionDetails[section].title} workspace is open behind this Settings panel.</p>
              <button type="button" onClick={() => setOpen(false)}>
                Continue to {sectionDetails[section].title}
              </button>
            </div>
          )}
          <button className="hms-customizer-footer" type="button" onClick={() => setOpen(false)}>
            Done <ChevronDown size={15} />
          </button>
        </section>
      )}
    </div>
  );
}
