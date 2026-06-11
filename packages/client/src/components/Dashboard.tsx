import React from "react";
import { type Player } from "../api";
import { JobBoard } from "./JobBoard";
import "./Dashboard.css";

interface Props {
  player: Player;
}

export function Dashboard({ player }: Props) {
  const company = player.company;

  return (
    <div className="dashboard">
      <header className="dashboard__header">
        <span className="dashboard__title">Air Baron</span>
        <div className="dashboard__pilot">
          <span className="dashboard__label">Pilot</span>
          <span className="dashboard__value">{player.username}</span>
        </div>
        <div className="dashboard__balance">
          <span className="dashboard__label">Personal</span>
          <span className="dashboard__value dashboard__value--money">
            ${Number(player.personalBalance).toLocaleString()}
          </span>
        </div>
        {company && (
          <>
            <div className="dashboard__company">
              <span className="dashboard__label">Company</span>
              <span className="dashboard__value">{company.name}</span>
            </div>
            <div className="dashboard__balance">
              <span className="dashboard__label">Company Funds</span>
              <span className="dashboard__value dashboard__value--money">
                ${Number(company.balance).toLocaleString()}
              </span>
            </div>
            <div className="dashboard__reputation">
              <span className="dashboard__label">Reputation</span>
              <span className="dashboard__value">{company.reputation} / 100</span>
            </div>
          </>
        )}
      </header>
      <main className="dashboard__main">
        <JobBoard />
      </main>
    </div>
  );
}
