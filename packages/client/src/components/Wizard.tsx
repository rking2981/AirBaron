import React, { useState } from "react";
import { registerPlayer, createCompany, type Player, type Company } from "../api";
import "./Wizard.css";

interface Props {
  onComplete: (player: Player, company: Company) => void;
  existingPlayer?: Player;
}

type Step = "pilot" | "company" | "difficulty" | "ready";

interface Difficulty {
  id: string;
  label: string;
  cash: number;
  aircraft: string;
  aircraftValue: number;
}

const DIFFICULTIES: Difficulty[] = [
  { id: "easy_pax", label: "Easy Pax", cash: 2_000_000, aircraft: "Passenger 737",  aircraftValue: 3_800_000 },
  { id: "easy",     label: "Easy",     cash: 1_000_000, aircraft: "LearJet 45",      aircraftValue: 2_100_000 },
  { id: "medium",   label: "Medium",   cash:   500_000, aircraft: "Cessna Caravan",  aircraftValue:   620_000 },
  { id: "hard",     label: "Hard",     cash:   250_000, aircraft: "Cessna C172",     aircraftValue:   185_000 },
  { id: "career",   label: "Career",   cash:   100_000, aircraft: "Cessna C172",     aircraftValue:   185_000 },
  { id: "nomad",    label: "Nomad",    cash:     1_000, aircraft: "Cessna C172",     aircraftValue:   185_000 },
];

const SIM_VERSIONS = [
  { id: "msfs2024", label: "MSFS 2024" },
  { id: "msfs2020", label: "MSFS 2020" },
  { id: "xplane12", label: "X-Plane 12" },
];

export function Wizard({ onComplete, existingPlayer }: Props) {
  const [step, setStep] = useState<Step>(existingPlayer ? "company" : "pilot");

  // Pilot step
  const [username, setUsername] = useState(existingPlayer?.username ?? "");
  const [email, setEmail] = useState(existingPlayer?.email ?? "");
  const [displayName, setDisplayName] = useState(existingPlayer?.displayName ?? "");

  // Company step
  const [companyName, setCompanyName] = useState("");
  const [simVersion, setSimVersion] = useState("msfs2024");

  // Difficulty step
  const [difficulty, setDifficulty] = useState<Difficulty>(DIFFICULTIES[2]); // Medium default
  const [sellAircraft, setSellAircraft] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [player, setPlayer] = useState<Player | null>(existingPlayer ?? null);

  async function handlePilotNext(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const p = await registerPlayer(username.trim(), email.trim(), displayName.trim() || username.trim());
      setPlayer(p);
      setStep("company");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleFinish() {
    if (!player) return;
    setError(null);
    setLoading(true);
    try {
      const effectiveCash = sellAircraft ? difficulty.cash + difficulty.aircraftValue : difficulty.cash;
      const company = await createCompany(player.id, companyName.trim(), effectiveCash, simVersion);
      onComplete(player, company);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create company");
    } finally {
      setLoading(false);
    }
  }

  const totalSteps = 4;
  const stepIndex = { pilot: 1, company: 2, difficulty: 3, ready: 4 }[step];

  return (
    <div className="wizard-screen">
      <div className="wizard">

        {/* Header */}
        <div className="wizard__header">
          <div className="wizard__brand">Air Baron</div>
          <div className="wizard__subtitle">New Company Setup</div>
        </div>

        {/* Progress */}
        <div className="wizard__progress">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div
              key={i}
              className={`wizard__pip ${i + 1 <= stepIndex ? "wizard__pip--done" : ""} ${i + 1 === stepIndex ? "wizard__pip--active" : ""}`}
            />
          ))}
        </div>

        {/* Steps */}
        {step === "pilot" && (
          <form className="wizard__body" onSubmit={handlePilotNext}>
            <h2 className="wizard__title">Create Your Pilot Profile</h2>
            <p className="wizard__desc">Choose a callsign and enter your email to get started.</p>
            <div className="wizard__fields">
              <label className="wizard__label">
                Your Name
                <input
                  className="wizard__input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Ryan King"
                  required
                  autoFocus
                />
              </label>
              <label className="wizard__label">
                Callsign
                <input
                  className="wizard__input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="YourCallsign"
                  required
                />
              </label>
              <label className="wizard__label">
                Email
                <input
                  className="wizard__input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>
            </div>
            {error && <p className="wizard__error">{error}</p>}
            <div className="wizard__actions">
              <span />
              <button className="wizard__btn wizard__btn--primary" type="submit" disabled={loading}>
                {loading ? "Creating…" : "Next →"}
              </button>
            </div>
          </form>
        )}

        {step === "company" && (
          <div className="wizard__body">
            <h2 className="wizard__title">Name Your Company</h2>
            <p className="wizard__desc">This is the name of your cargo and passenger airline.</p>
            <div className="wizard__fields">
              <label className="wizard__label">
                Company Name
                <input
                  className="wizard__input"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Baron Air Freight"
                  autoFocus
                />
              </label>
              <label className="wizard__label">
                Flight Simulator
                <div className="wizard__sim-btns">
                  {SIM_VERSIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`wizard__sim-btn ${simVersion === s.id ? "wizard__sim-btn--selected" : ""}`}
                      onClick={() => setSimVersion(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </label>
            </div>
            <div className="wizard__actions">
              {!existingPlayer && (
                <button className="wizard__btn" onClick={() => setStep("pilot")}>← Back</button>
              )}
              {existingPlayer && <span />}
              <button
                className="wizard__btn wizard__btn--primary"
                onClick={() => setStep("difficulty")}
                disabled={!companyName.trim()}
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {step === "difficulty" && (
          <div className="wizard__body">
            <h2 className="wizard__title">Choose Difficulty</h2>
            <p className="wizard__desc">Sets your starting company balance and included aircraft.</p>
            <div className="wizard__difficulties">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  className={`wizard__diff ${difficulty.id === d.id ? "wizard__diff--selected" : ""}`}
                  onClick={() => { setDifficulty(d); setSellAircraft(false); }}
                  type="button"
                >
                  <span className="wizard__diff-label">{d.label}</span>
                  <span className="wizard__diff-desc">
                    ${d.cash.toLocaleString()} — {d.aircraft} included
                  </span>
                </button>
              ))}
            </div>
            <label className="wizard__sell-check">
              <input
                type="checkbox"
                checked={sellAircraft}
                onChange={(e) => setSellAircraft(e.target.checked)}
              />
              <span>
                Sell starting {difficulty.aircraft} for{" "}
                <strong>${difficulty.aircraftValue.toLocaleString()}</strong> cash instead
              </span>
            </label>
            <div className="wizard__actions">
              <button className="wizard__btn" onClick={() => setStep("company")}>← Back</button>
              <button className="wizard__btn wizard__btn--primary" onClick={() => setStep("ready")}>
                Next →
              </button>
            </div>
          </div>
        )}

        {step === "ready" && (
          <div className="wizard__body">
            <h2 className="wizard__title">Ready to Fly</h2>
            <p className="wizard__desc">Here's your setup. Click Launch to begin.</p>
            <div className="wizard__summary">
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Name</span>
                <span className="wizard__summary-value">{displayName || username}</span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Callsign</span>
                <span className="wizard__summary-value">{username}</span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Company</span>
                <span className="wizard__summary-value">{companyName}</span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Simulator</span>
                <span className="wizard__summary-value">{SIM_VERSIONS.find(s => s.id === simVersion)?.label}</span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Difficulty</span>
                <span className="wizard__summary-value">{difficulty.label}</span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Starting Aircraft</span>
                <span className="wizard__summary-value">
                  {sellAircraft ? `Sold for $${difficulty.aircraftValue.toLocaleString()}` : difficulty.aircraft}
                </span>
              </div>
              <div className="wizard__summary-row">
                <span className="wizard__summary-label">Starting Cash</span>
                <span className="wizard__summary-value wizard__summary-value--money">
                  ${(sellAircraft ? difficulty.cash + difficulty.aircraftValue : difficulty.cash).toLocaleString()}
                </span>
              </div>
            </div>
            {error && <p className="wizard__error">{error}</p>}
            <div className="wizard__actions">
              <button className="wizard__btn" onClick={() => setStep("difficulty")}>← Back</button>
              <button className="wizard__btn wizard__btn--primary" onClick={handleFinish} disabled={loading}>
                {loading ? "Launching…" : "Launch →"}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
