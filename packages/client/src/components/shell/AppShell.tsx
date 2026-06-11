import React, { useState } from "react";
import { type Player, type Company, type CargoJob } from "../../api";
import { TopNav, type NavSection } from "./TopNav";
import { StatusBar } from "./StatusBar";
import { Office } from "../Office";
import { JobBoard } from "../JobBoard";
import { MapView, type MapRoute } from "../MapView";
import { Market } from "../Market";
import { Fleet } from "../Fleet";
import { Bases } from "../Bases";
import { CustomLocations } from "../CustomLocations";
import "./AppShell.css";

interface Props {
  player: Player;
  onLogout: () => void;
}

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="coming-soon">
      <span className="coming-soon__label">{label}</span>
      <span className="coming-soon__sub">Coming soon</span>
    </div>
  );
}

export function AppShell({ player: initialPlayer, onLogout }: Props) {
  const [section, setSection] = useState<NavSection>("office");
  const [company, setCompany] = useState<Company | null>(initialPlayer.company);
  const [fleetRefreshKey, setFleetRefreshKey] = useState(0);
  const [mapRoutes, setMapRoutes] = useState<MapRoute[]>([]);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark" | "baron">(
    () => (localStorage.getItem("airbaron_theme") as "light" | "dark" | "baron") ?? "light"
  );

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : theme === "dark" ? "baron" : "light";
    setTheme(next);
    localStorage.setItem("airbaron_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  function navigate(next: NavSection) {
    if (next !== "cargo-ops") {
      setMapRoutes([]);
      setActiveRouteId(null);
    }
    setSection(next);
  }

  function handleBalanceChange(newBalance: number) {
    if (!company) return;
    setCompany({ ...company, balance: newBalance });
    setFleetRefreshKey((k) => k + 1);
  }

  function jobsToRoutes(jobs: CargoJob[]): MapRoute[] {
    return jobs.map((j) => ({
      id: j.id,
      originIcao: j.origin.icao,
      destIcao: j.destination.icao,
      originLon: j.origin.lon,
      originLat: j.origin.lat,
      destLon: j.destination.lon,
      destLat: j.destination.lat,
    }));
  }

  // Compose a player view with the latest company state
  const player = { ...initialPlayer, company };

  function renderPanel() {
    switch (section) {
      case "office":       return null; // handled separately as full-width
      case "cargo-ops":
        return company
          ? <JobBoard
              companyId={company.id}
              onJobsLoaded={(jobs) => { setMapRoutes(jobsToRoutes(jobs)); setActiveRouteId(null); }}
              onJobHover={(job) => setActiveRouteId(job?.id ?? null)}
              onJobSelect={(job) => setActiveRouteId(job?.id ?? null)}
            />
          : <ComingSoon label="Cargo Ops" />;
      case "pax-ops":      return <ComingSoon label="Passenger Operations" />;
      case "missions":     return <ComingSoon label="Missions" />;
      case "fleet":
        return company
          ? <Fleet companyId={company.id} refreshKey={fleetRefreshKey} />
          : <ComingSoon label="Fleet" />;
      case "market":
        return company
          ? <Market company={company} onBalanceChange={handleBalanceChange} />
          : <ComingSoon label="Market" />;
      case "bases":
        return company
          ? <Bases
              companyId={company.id}
              playerId={initialPlayer.id}
              balance={company.balance}
              onBalanceChange={handleBalanceChange}
            />
          : <ComingSoon label="Bases" />;
      case "custom-locations":
        return <CustomLocations playerId={initialPlayer.id} />;
      case "company-info": return <ComingSoon label="Company Info" />;
      case "management":   return <ComingSoon label="Management" />;
    }
  }

  const isOffice = section === "office";

  return (
    <div className="appshell">
      <TopNav
        active={section}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <StatusBar player={player} onLogout={onLogout} />
      {isOffice ? (
        <div className="appshell__office">
          <Office onNavigate={navigate} companyName={company?.name} />
        </div>
      ) : (
        <div className="appshell__body">
          <div className="appshell__left">
            {renderPanel()}
          </div>
          <div className="appshell__right">
            <MapView routes={mapRoutes} activeRouteId={activeRouteId} />
          </div>
        </div>
      )}
    </div>
  );
}
