import React, { useState, useEffect } from "react";
import {
  fetchCustomLocations,
  createCustomLocation,
  deleteCustomLocation,
  type CustomLocation,
} from "../api";
import "./CustomLocations.css";

const SURFACE_TYPES = ["paved", "grass", "gravel", "water", "helipad"] as const;
const SURFACE_LABEL: Record<string, string> = {
  paved: "Paved", grass: "Grass", gravel: "Gravel", water: "Water / Seaplane", helipad: "Helipad",
};

interface Props {
  playerId: string;
}

function emptyForm() {
  return { code: "", name: "", lat: "", lon: "", elevationFt: "", runwayLengthM: "", surfaceType: "paved" };
}

export function CustomLocations({ playerId }: Props) {
  const [locations, setLocations] = useState<CustomLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomLocations(playerId)
      .then(setLocations)
      .catch(() => setLocations([]))
      .finally(() => setLoading(false));
  }, [playerId]);

  function setField(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const loc = await createCustomLocation({
        playerId,
        code: form.code,
        name: form.name,
        latitude: parseFloat(form.lat),
        longitude: parseFloat(form.lon),
        elevationFt: parseInt(form.elevationFt) || 0,
        runwayLengthM: parseInt(form.runwayLengthM) || 0,
        surfaceType: form.surfaceType,
      });
      setLocations((l) => [...l, loc]);
      setShowForm(false);
      setForm(emptyForm());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(icao: string) {
    setDeleteError(null);
    try {
      await deleteCustomLocation(icao, playerId);
      setLocations((l) => l.filter((x) => x.icao !== icao));
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  return (
    <div className="custom-loc">
      <div className="custom-loc__header">
        <h2>Custom Locations</h2>
        <button className="custom-loc__add-btn" onClick={() => { setShowForm(true); setError(null); }}>
          + New Location
        </button>
      </div>
      <p className="custom-loc__hint">
        Register scenic spots, bush strips, helipads, or off-grid airports not in MSFS. All custom locations are shared — other players can see and use them too.
      </p>

      {deleteError && <p className="custom-loc__error">{deleteError}</p>}

      {showForm && (
        <form className="custom-loc__form" onSubmit={handleCreate}>
          <div className="custom-loc__form-grid">
            <label className="custom-loc__label">
              Short Code <span className="custom-loc__muted">(auto-prefixed CX-)</span>
              <input
                className="custom-loc__input"
                value={form.code}
                onChange={(e) => setField("code", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                placeholder="MYSPOT"
                maxLength={5}
                required
                autoFocus
              />
            </label>
            <label className="custom-loc__label">
              Name
              <input
                className="custom-loc__input"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Alpine Meadow Strip"
                required
              />
            </label>
            <label className="custom-loc__label">
              Latitude
              <input
                className="custom-loc__input"
                value={form.lat}
                onChange={(e) => setField("lat", e.target.value)}
                placeholder="e.g. 47.5213"
                required
              />
            </label>
            <label className="custom-loc__label">
              Longitude
              <input
                className="custom-loc__input"
                value={form.lon}
                onChange={(e) => setField("lon", e.target.value)}
                placeholder="e.g. 8.7293"
                required
              />
            </label>
            <label className="custom-loc__label">
              Elevation (ft)
              <input
                className="custom-loc__input"
                value={form.elevationFt}
                onChange={(e) => setField("elevationFt", e.target.value)}
                placeholder="e.g. 4200"
                type="number"
              />
            </label>
            <label className="custom-loc__label">
              Usable Length (m)
              <input
                className="custom-loc__input"
                value={form.runwayLengthM}
                onChange={(e) => setField("runwayLengthM", e.target.value)}
                placeholder="e.g. 450"
                type="number"
              />
            </label>
            <label className="custom-loc__label">
              Surface Type
              <select
                className="custom-loc__input"
                value={form.surfaceType}
                onChange={(e) => setField("surfaceType", e.target.value)}
              >
                {SURFACE_TYPES.map((s) => (
                  <option key={s} value={s}>{SURFACE_LABEL[s]}</option>
                ))}
              </select>
            </label>
          </div>
          {error && <p className="custom-loc__error">{error}</p>}
          <div className="custom-loc__form-actions">
            <button type="button" className="custom-loc__cancel-btn" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="custom-loc__save-btn" disabled={saving}>
              {saving ? "Saving…" : "Create Location"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="custom-loc__status">Loading…</p>
      ) : locations.length === 0 && !showForm ? (
        <p className="custom-loc__status">No custom locations yet. Click + New Location to add one.</p>
      ) : (
        <div className="custom-loc__scroll">
          <table className="custom-loc__table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Lat / Lon</th>
                <th>Elevation</th>
                <th>Length</th>
                <th>Surface</th>
                <th>Added By</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.icao}>
                  <td className="custom-loc__code">{loc.icao}</td>
                  <td>{loc.name}</td>
                  <td className="custom-loc__coords">
                    {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                  </td>
                  <td>{loc.elevationFt.toLocaleString()} ft</td>
                  <td>{loc.runwayLengthM > 0 ? `${loc.runwayLengthM} m` : "—"}</td>
                  <td className="custom-loc__surface">{SURFACE_LABEL[loc.surfaceType] ?? loc.surfaceType}</td>
                  <td className="custom-loc__creator">
                    {loc.isOwner ? <span className="custom-loc__you">You</span> : loc.creatorName}
                  </td>
                  <td>
                    {loc.isOwner && (
                      <button
                        className="custom-loc__delete-btn"
                        onClick={() => handleDelete(loc.icao)}
                        title="Delete location"
                      >
                        ✕
                      </button>
                    )}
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
