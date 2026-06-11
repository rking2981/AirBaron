import React, { useState } from "react";
import { registerPlayer, type Player } from "../api";
import "./Form.css";

interface Props {
  onRegistered: (player: Player) => void;
}

export function Register({ onRegistered }: Props) {
  const [username, setUsername] = useState("");
  const [email, setEmail]       = useState("");
  const [error, setError]       = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const player = await registerPlayer(username.trim(), email.trim());
      onRegistered(player);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="form-screen">
      <div className="form-card">
        <h1 className="form-card__title">Air Baron</h1>
        <p className="form-card__subtitle">Create your pilot profile to begin.</p>
        <form onSubmit={handleSubmit} className="form-card__form">
          <label className="form-label">
            Callsign
            <input
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="YourCallsign"
              required
              autoFocus
            />
          </label>
          <label className="form-label">
            Email
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="form-btn" type="submit" disabled={loading}>
            {loading ? "Creating…" : "Create Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
