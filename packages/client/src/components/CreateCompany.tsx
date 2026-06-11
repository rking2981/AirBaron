import React, { useState } from "react";
import { createCompany, type Player, type Company } from "../api";
import "./Form.css";

interface Props {
  player: Player;
  onCreated: (company: Company) => void;
}

export function CreateCompany({ player, onCreated }: Props) {
  const [name, setName]       = useState("");
  const [error, setError]     = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const company = await createCompany(player.id, name.trim());
      onCreated(company);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create company");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="form-screen">
      <div className="form-card">
        <h1 className="form-card__title">Found Your Company</h1>
        <p className="form-card__subtitle">
          Welcome, {player.username}. You start with{" "}
          <span className="form-card__highlight">
            ${Number(player.personalBalance).toLocaleString()}
          </span>{" "}
          personal funds and{" "}
          <span className="form-card__highlight">$100,000</span> company capital.
        </p>
        <form onSubmit={handleSubmit} className="form-card__form">
          <label className="form-label">
            Company Name
            <input
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Baron Air Freight"
              required
              autoFocus
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="form-btn" type="submit" disabled={loading}>
            {loading ? "Founding…" : "Found Company"}
          </button>
        </form>
      </div>
    </div>
  );
}
