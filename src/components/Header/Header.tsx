import type { JSX } from "react";
import { Link } from "react-router-dom";
import "./Header.css";
import {
  AiOutlineClose,
  AiOutlineMenu,
  AiOutlineMoon,
  AiOutlineSun,
} from "react-icons/ai";
import { useTheme, type AppTheme } from "../../contexts/ThemeContext";

type HeaderProps = {
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
};

const THEME_OPTIONS: Array<{ id: AppTheme; label: string }> = [
  { id: "green", label: "Green" },
  { id: "navy", label: "Navy" },
];

export default function Header({
  onToggleSidebar,
  isSidebarOpen,
}: HeaderProps): JSX.Element {
  const { theme, mode, setTheme, toggleMode } = useTheme();

  return (
    <header className="App-header">
      <button
        className={`hamburger ${isSidebarOpen ? "open" : ""}`}
        aria-label={isSidebarOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={isSidebarOpen}
        aria-controls="app-navigation"
        onClick={onToggleSidebar}
      >
        {isSidebarOpen ? (
          <AiOutlineClose className="icon close-icon" />
        ) : (
          <AiOutlineMenu className="icon hamburger-icon" />
        )}
      </button>
      <div className="header-content">
        <Link to="/home" className="header-brand" aria-label="Home">
          Chaz McKinney
        </Link>
      </div>
      <div className="theme-controls">
        <label className="theme-setting">
          <span className="theme-setting-label">Theme</span>
          <select
            className="theme-setting-select"
            value={theme}
            onChange={(event) => setTheme(event.target.value as AppTheme)}
          >
            {THEME_OPTIONS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="mode-toggle"
          onClick={toggleMode}
          aria-label={
            mode === "light" ? "Switch to dark mode" : "Switch to light mode"
          }
          title={mode === "light" ? "Dark mode" : "Light mode"}
        >
          {mode === "light" ? <AiOutlineMoon /> : <AiOutlineSun />}
        </button>
      </div>
    </header>
  );
}
