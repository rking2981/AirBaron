import React, { useState } from "react";
import "./TopNav.css";

export type NavSection =
  | "office"
  | "cargo-ops"
  | "pax-ops"
  | "missions"
  | "fleet"
  | "market"
  | "bases"
  | "custom-locations"
  | "company-info"
  | "management";

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: "office",            label: "My Office" },
  { id: "cargo-ops",         label: "Cargo Ops" },
  { id: "pax-ops",           label: "Pax Ops" },
  { id: "missions",          label: "Missions" },
  { id: "fleet",             label: "Fleet" },
  { id: "market",            label: "Market" },
  { id: "bases",             label: "Bases" },
  { id: "custom-locations",  label: "Custom Locations" },
  { id: "company-info",      label: "Company Info" },
  { id: "management",        label: "Management" },
];

interface Props {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  theme: "light" | "dark" | "baron";
  onToggleTheme: () => void;
}

export function TopNav({ active, onNavigate, theme, onToggleTheme }: Props) {
  return (
    <nav className="topnav">
      <div className="topnav__brand">Air Baron</div>
      <div className="topnav__items">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`topnav__item ${active === item.id ? "topnav__item--active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button className="topnav__theme" onClick={onToggleTheme} title={`Switch to ${theme === "light" ? "dark" : theme === "dark" ? "baron" : "light"} theme`}>
        {theme === "light" ? "☾" : theme === "dark" ? "♛" : "☀"}
      </button>
    </nav>
  );
}
