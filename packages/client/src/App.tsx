import React, { useState, useEffect } from "react";
import { getPlayer, type Player, type Company } from "./api";
import { Wizard } from "./components/Wizard";
import { CompanyChooser } from "./components/CompanyChooser";
import { AppShell } from "./components/shell/AppShell";

type Screen = "loading" | "wizard" | "chooser" | "dashboard";

export default function App() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    const saved = (localStorage.getItem("airbaron_theme") ?? "light") as "light" | "dark" | "baron";
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  useEffect(() => {
    const savedId = localStorage.getItem("airbaron_player_id");
    if (!savedId) {
      setScreen("wizard");
      return;
    }
    getPlayer(savedId)
      .then((p) => {
        setPlayer(p);
        setScreen(p.company ? "chooser" : "wizard");
      })
      .catch(() => {
        localStorage.removeItem("airbaron_player_id");
        setScreen("wizard");
      });
  }, []);

  function handleWizardComplete(p: Player, company: Company) {
    localStorage.setItem("airbaron_player_id", p.id);
    setPlayer({ ...p, company });
    // If they were already logged in (adding a new company), go to chooser to pick from the list
    if (player) {
      setScreen("chooser");
    } else {
      setScreen("dashboard");
    }
  }

  function handleLogout() {
    localStorage.removeItem("airbaron_player_id");
    setPlayer(null);
    setScreen("wizard");
  }

  if (screen === "loading") {
    return <div className="app-loading"><span>Loading…</span></div>;
  }

  if (screen === "wizard") {
    return <Wizard onComplete={handleWizardComplete} existingPlayer={player ?? undefined} />;
  }

  if (screen === "chooser" && player) {
    return (
      <CompanyChooser
        player={player}
        onLoad={(company) => {
          setPlayer({ ...player, company });
          setScreen("dashboard");
        }}
        onNew={() => setScreen("wizard")}
      />
    );
  }

  if (screen === "dashboard" && player) {
    return <AppShell player={player} onLogout={() => setScreen("chooser")} />;
  }

  return null;
}
