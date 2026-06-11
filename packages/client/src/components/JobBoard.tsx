import React, { useState, useEffect } from "react";
import { fetchProximityJobs, type CargoJob } from "../api";
import "./JobBoard.css";

function formatExpiry(iso: string): string {
  const d = new Date(iso);
  const ms = d.getTime() - Date.now();
  if (ms <= 0) return "Expired";
  return d.toLocaleDateString(undefined, { month: "2-digit", day: "2-digit", year: "2-digit" });
}

function formatCountdown(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(" ");
}

function expiryUrgency(iso: string): string {
  const h = (new Date(iso).getTime() - Date.now()) / 3600000;
  if (h <= 4) return "expires--critical";
  if (h <= 12) return "expires--warning";
  return "";
}

interface Props {
  companyId: string;
  onJobsLoaded?: (jobs: CargoJob[]) => void;
  onJobHover?: (job: CargoJob | null) => void;
  onJobSelect?: (job: CargoJob | null) => void;
}

export function JobBoard({ companyId, onJobsLoaded, onJobHover, onJobSelect }: Props) {
  const [jobs, setJobs] = useState<CargoJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedJob = jobs.find((j) => j.id === selectedId) ?? null;

  useEffect(() => { loadJobs(); }, [companyId]);

  async function loadJobs() {
    setLoading(true);
    setError(null);
    setSelectedId(null);
    setJobs([]);
    onJobSelect?.(null);
    onJobsLoaded?.([]);
    try {
      const results = await fetchProximityJobs(companyId);
      setJobs(results);
      onJobsLoaded?.(results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  function handleRowClick(job: CargoJob) {
    const next = selectedId === job.id ? null : job.id;
    setSelectedId(next);
    onJobSelect?.(next ? job : null);
  }

  return (
    <div className="job-board">
      <div className="job-board__header">
        <div>
          <h2>Cargo Job Board</h2>
          {!loading && jobs.length > 0 && (
            <span className="job-board__count">{jobs.length} jobs near your bases</span>
          )}
        </div>
        <button className="job-board__btn" onClick={loadJobs} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      {error && <p className="job-board__error">{error}</p>}

      {jobs.length > 0 && (
        <div className="job-board__scroll">
          <table className="job-board__table">
            <thead>
              <tr>
                <th className="col-sel"></th>
                <th className="col-icao">From ICAO</th>
                <th className="col-city">From City</th>
                <th className="col-country">From Country</th>
                <th className="col-icao">To ICAO</th>
                <th className="col-city">To City</th>
                <th className="col-dist">Distance</th>
                <th className="col-cargo">Cargo</th>
                <th className="col-qty">Quantity</th>
                <th className="col-fee">Fee</th>
                <th className="col-exp">Expiry</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const isSelected = selectedId === job.id;
                return (
                  <tr
                    key={job.id}
                    className={isSelected ? "job-board__row--selected" : ""}
                    onClick={() => handleRowClick(job)}
                    onMouseEnter={() => onJobHover?.(job)}
                    onMouseLeave={() => onJobHover?.(null)}
                  >
                    <td className="col-sel">
                      {isSelected && <span className="job-board__arrow">▶</span>}
                    </td>
                    <td className="col-icao jb-icao">{job.origin.icao}</td>
                    <td className="col-city">{job.origin.city}</td>
                    <td className="col-country">{job.origin.country}</td>
                    <td className="col-icao jb-icao">{job.destination.icao}</td>
                    <td className="col-city">{job.destination.city}</td>
                    <td className="col-dist">{job.distanceKm} km</td>
                    <td className="col-cargo">{job.cargoType}</td>
                    <td className="col-qty">{job.weightKg.toLocaleString()} kg</td>
                    <td className="col-fee jb-fee">${job.payoutCash.toLocaleString()}</td>
                    <td className={`col-exp ${expiryUrgency(job.expiresAt)}`}>
                      {formatExpiry(job.expiresAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && jobs.length === 0 && !error && (
        <p className="job-board__empty">No jobs found near your bases.</p>
      )}

      {/* Job Details Panel */}
      {selectedJob && <JobDetails job={selectedJob} />}
    </div>
  );
}

function JobDetails({ job }: { job: CargoJob }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const urgency = expiryUrgency(job.expiresAt);
  const ratePerKg = (job.payoutCash / job.weightKg).toFixed(2);

  return (
    <div className="job-details">

      {/* Route strip */}
      <div className="job-details__route">
        <div className="job-details__airport">
          <span className="jd-icao">{job.origin.icao}</span>
          <span className="jd-city">{job.origin.city}</span>
          <span className="jd-country">{job.origin.country}</span>
        </div>
        <div className="job-details__route-line">
          <span className="jd-dist">{job.distanceKm.toLocaleString()} km</span>
          <div className="jd-line">
            <img className="jd-plane-icon" src="/origin.png" alt="origin" />
            <span className="jd-dash" />
            <img className="jd-plane-icon" src="/destination.png" alt="destination" />
          </div>
        </div>
        <div className="job-details__airport job-details__airport--dest">
          <span className="jd-icao">{job.destination.icao}</span>
          <span className="jd-city">{job.destination.city}</span>
          <span className="jd-country">{job.destination.country}</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="job-details__stats">
        <div className="jd-stat">
          <span className="jd-stat__label">Cargo</span>
          <span className="jd-stat__value">{job.cargoType}</span>
        </div>
        <div className="jd-stat">
          <span className="jd-stat__label">Weight</span>
          <span className="jd-stat__value">{job.weightKg.toLocaleString()} kg</span>
        </div>
        <div className="jd-stat">
          <span className="jd-stat__label">Rate</span>
          <span className="jd-stat__value">${ratePerKg}/kg</span>
        </div>
        <div className="jd-stat jd-stat--payout">
          <span className="jd-stat__label">Payout</span>
          <span className="jd-stat__value jd-stat__value--payout">${job.payoutCash.toLocaleString()}</span>
        </div>
        <div className={`jd-stat jd-stat--timer ${urgency}`}>
          <span className="jd-stat__label">Expires In</span>
          <span className="jd-stat__value">{formatCountdown(job.expiresAt)}</span>
        </div>
      </div>

      {/* Action bar */}
      <div className="job-details__actions">
        <span className="job-details__origin-full">{job.origin.name}</span>
        <button className="job-details__btn job-details__btn--accept" disabled title="Coming soon">
          Accept Job
        </button>
      </div>

    </div>
  );
}
