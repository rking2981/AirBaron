import React, { useState, useEffect, useRef } from "react";
import {
  fetchBases,
  establishBase,
  abandonBase,
  searchAirports,
  type Base,
  type AirportSearchResult,
} from "../api";
import "./Bases.css";

interface Props {
  companyId: string;
  playerId: string;
  balance: number;
  onBalanceChange: (newBalance: number) => void;
}

export function Bases({ companyId, playerId, balance, onBalanceChange }: Props) {
  const [bases, setBases] = useState<Base[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AirportSearchResult[]>([]);
  const [selected, setSelected] = useState<AirportSearchResult | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchBases(companyId)
      .then(setBases)
      .catch(() => setBases([]))
      .finally(() => setLoading(false));
  }, [companyId]);

  function handleQueryChange(val: string) {
    setQuery(val);
    setSelected(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.length < 2) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      const r = await searchAirports(val);
      setResults(r);
    }, 250);
  }

  function selectAirport(airport: AirportSearchResult) {
    setSelected(airport);
    setQuery(`${airport.icao} — ${airport.name}`);
    setResults([]);
    if (!displayName) setDisplayName(airport.name);
  }

  async function handleEstablish(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const result = await establishBase(companyId, selected.icao, displayName || undefined);
      onBalanceChange(result.newBalance);
      const updated = await fetchBases(companyId);
      setBases(updated);
      setShowForm(false);
      setQuery("");
      setDisplayName("");
      setSelected(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to establish base");
    } finally {
      setSaving(false);
    }
  }

  async function handleAbandon(baseId: string) {
    try {
      await abandonBase(baseId, companyId);
      setBases((b) => b.filter((x) => x.id !== baseId));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to abandon base");
    }
  }

  const estimatedPrice = selected
    ? runwayPrice(selected.runwayLengthM)
    : null;
  const canAfford = estimatedPrice != null ? balance >= estimatedPrice : false;

  return (
    <div className="bases">
      <div className="bases__header">
        <h2>Bases</h2>
        <button className="bases__add-btn" onClick={() => { setShowForm(true); setError(null); }}>
          + Establish Base
        </button>
      </div>
      <p className="bases__hint">
        Bases give your aircraft a home airport and unlock local route bonuses. Priced by runway length.
      </p>

      {showForm && (
        <form className="bases__form" onSubmit={handleEstablish}>
          <h3 className="bases__form-title">Establish New Base</h3>
          <div className="bases__search-wrap">
            <label className="bases__label">
              Airport
              <div className="bases__typeahead">
                <input
                  className="bases__input"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder="Search by ICAO, name, or city…"
                  autoFocus
                  autoComplete="off"
                />
                {results.length > 0 && (
                  <ul className="bases__dropdown">
                    {results.map((r) => (
                      <li key={r.icao} onClick={() => selectAirport(r)}>
                        <span className="bases__dd-icao">{r.icao}</span>
                        <span className="bases__dd-name">{r.name}</span>
                        <span className="bases__dd-meta">
                          {r.city}{r.runwayLengthM > 0 ? ` · ${r.runwayLengthM} m` : ""}
                          {r.isCustom ? " · Custom" : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </label>
            <label className="bases__label">
              Display Name <span className="bases__optional">(optional)</span>
              <input
                className="bases__input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Western Hub"
              />
            </label>
          </div>

          {selected && (
            <div className="bases__price-preview">
              <div className="bases__price-row">
                <span>Airport</span>
                <span className="bases__price-val">{selected.icao} — {selected.name}</span>
              </div>
              <div className="bases__price-row">
                <span>Runway Length</span>
                <span className="bases__price-val">
                  {selected.runwayLengthM > 0 ? `${selected.runwayLengthM} m` : "Helipad / Water"}
                </span>
              </div>
              <div className="bases__price-row bases__price-total">
                <span>Establishment Cost</span>
                <span className={`bases__price-val ${!canAfford ? "bases__price-val--red" : ""}`}>
                  ${estimatedPrice?.toLocaleString()}
                  {!canAfford && " (insufficient funds)"}
                </span>
              </div>
            </div>
          )}

          {error && <p className="bases__error">{error}</p>}

          <div className="bases__form-actions">
            <button
              type="button"
              className="bases__cancel-btn"
              onClick={() => { setShowForm(false); setQuery(""); setSelected(null); setDisplayName(""); }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bases__save-btn"
              disabled={saving || !selected || !canAfford}
            >
              {saving ? "Processing…" : "Establish Base"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="bases__status">Loading…</p>
      ) : bases.length === 0 && !showForm ? (
        <p className="bases__status">No bases yet. Establish your first base to get started.</p>
      ) : (
        <div className="bases__scroll">
          <table className="bases__table">
            <thead>
              <tr>
                <th>ICAO</th>
                <th>Name</th>
                <th>Location</th>
                <th>Runway</th>
                <th>Surface</th>
                <th>Cost Paid</th>
                <th>Established</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bases.map((base) => (
                <tr key={base.id}>
                  <td className="bases__icao">{base.airportIcao}</td>
                  <td>{base.displayName}</td>
                  <td className="bases__location">
                    {base.airport.city}{base.airport.country ? `, ${base.airport.country}` : ""}
                  </td>
                  <td>{base.airport.runwayLengthM > 0 ? `${base.airport.runwayLengthM} m` : "—"}</td>
                  <td className="bases__surface">{base.airport.surfaceType ?? "—"}</td>
                  <td>${base.purchasePrice.toLocaleString()}</td>
                  <td className="bases__date">{new Date(base.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="bases__abandon-btn"
                      onClick={() => {
                        if (confirm(`Abandon base at ${base.airportIcao}? This cannot be undone.`)) {
                          handleAbandon(base.id);
                        }
                      }}
                    >
                      Abandon
                    </button>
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

function runwayPrice(runwayM: number): number {
  if (runwayM === 0)   return 25000;
  if (runwayM < 500)   return 40000;
  if (runwayM < 1000)  return 75000;
  if (runwayM < 2000)  return 150000;
  return 350000;
}
