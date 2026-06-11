import React, { useState, useEffect } from "react";
import { fetchFleet, type FleetAircraft } from "../api";
import "./Fleet.css";

const CATEGORY_LABEL: Record<string, string> = {
  light_ga:    "Light GA",
  heavy_ga:    "Heavy GA",
  turboprop:   "Turboprop",
  regional_jet: "Regional Jet",
  airliner:    "Airliner",
};

function ConditionBar({ pct }: { pct: number }) {
  const color = pct >= 75 ? "var(--accent-green)" : pct >= 40 ? "var(--accent-yellow)" : "var(--accent-red)";
  return (
    <div className="fleet__cond-track">
      <div className="fleet__cond-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

interface Props {
  companyId: string;
  refreshKey?: number;
}

export function Fleet({ companyId, refreshKey }: Props) {
  const [fleet, setFleet] = useState<FleetAircraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchFleet(companyId)
      .then(setFleet)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [companyId, refreshKey]);

  if (loading) return <p className="fleet__status">Loading fleet…</p>;
  if (error)   return <p className="fleet__status fleet__status--error">{error}</p>;

  return (
    <div className="fleet">
      <div className="fleet__header">
        <h2>Company Fleet</h2>
        <span className="fleet__count">{fleet.length} aircraft</span>
      </div>

      {fleet.length === 0 ? (
        <p className="fleet__empty">No aircraft yet — visit the Market to buy one.</p>
      ) : (
        <div className="fleet__scroll">
          <table className="fleet__table">
            <thead>
              <tr>
                <th>Registration</th>
                <th>Aircraft</th>
                <th>Category</th>
                <th>Based At</th>
                <th>Cargo</th>
                <th>Range</th>
                <th>Condition</th>
              </tr>
            </thead>
            <tbody>
              {fleet.map((a) => (
                <tr key={a.id}>
                  <td className="fleet__reg">{a.registrationNumber}</td>
                  <td>
                    <span className="fleet__manufacturer">{a.manufacturer}</span>
                    <span className="fleet__model">{a.model}</span>
                  </td>
                  <td className="fleet__category">{CATEGORY_LABEL[a.category] ?? a.category}</td>
                  <td className="fleet__icao">{a.currentAirportIcao}</td>
                  <td>{a.cargoCapacityKg.toLocaleString()} kg</td>
                  <td>{a.rangeKm.toLocaleString()} km</td>
                  <td>
                    <div className="fleet__cond">
                      <ConditionBar pct={a.conditionPercent} />
                      <span className="fleet__cond-pct">{a.conditionPercent}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
