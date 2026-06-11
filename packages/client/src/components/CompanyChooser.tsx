import React, { useState, useEffect } from "react";
import { fetchPlayerCompanies, type Player, type Company } from "../api";
import "./CompanyChooser.css";

const SIM_LABELS: Record<string, string> = {
  msfs2024: "MSFS 2024",
  msfs2020: "MSFS 2020",
  xplane12: "X-Plane 12",
};

interface Props {
  player: Player;
  onLoad: (company: Company) => void;
  onNew: () => void;
}

export function CompanyChooser({ player, onLoad, onNew }: Props) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selected, setSelected] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlayerCompanies(player.id)
      .then((list) => {
        setCompanies(list);
        if (list.length === 1) setSelected(list[0]);
      })
      .finally(() => setLoading(false));
  }, [player.id]);

  return (
    <div className="chooser-screen">
      <div className="chooser">
        <div className="chooser__header">
          <div className="chooser__brand">Air Baron</div>
          <div className="chooser__subtitle">Choose a Company</div>
        </div>

        <div className="chooser__body">
          {loading && <p className="chooser__empty">Loading…</p>}
          {!loading && companies.length === 0 && (
            <p className="chooser__empty">No companies found.</p>
          )}
          {!loading && companies.map((c) => (
            <button
              key={c.id}
              className={`chooser__card ${selected?.id === c.id ? "chooser__card--selected" : ""}`}
              onClick={() => setSelected(c)}
            >
              <div className="chooser__card-header">
                <div className="chooser__logo-placeholder">
                  <span className="chooser__logo-initials">
                    {c.name.split(" ").map((w: string) => w[0]).slice(0, 3).join("")}
                  </span>
                </div>
                <span className="chooser__card-company">{c.name}</span>
                <div className="chooser__card-meta">
                  {c.playerName && <span className="chooser__card-meta-item">{c.playerName}</span>}
                  {c.simVersion && <span className="chooser__card-meta-item chooser__card-meta-item--sim">{SIM_LABELS[c.simVersion] ?? c.simVersion}</span>}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="chooser__actions">
          <button className="chooser__btn" onClick={onNew}>New Company</button>
          <button
            className="chooser__btn chooser__btn--primary"
            onClick={() => selected && onLoad(selected)}
            disabled={!selected}
          >
            Load Company →
          </button>
        </div>
      </div>
    </div>
  );
}
