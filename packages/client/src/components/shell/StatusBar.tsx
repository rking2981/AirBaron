import React, { useEffect, useState } from "react";
import { type Player } from "../../api";
import "./StatusBar.css";

interface Props {
  player: Player;
  onLogout: () => void;
}

export function StatusBar({ player, onLogout }: Props) {
  const [utc, setUtc] = useState(utcNow());

  useEffect(() => {
    const id = setInterval(() => setUtc(utcNow()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="statusbar">
      <span className="statusbar__item">
        <span className="statusbar__label">Pilot</span>
        <span className="statusbar__value">{player.username}</span>
      </span>
      <span className="statusbar__sep" />
      <span className="statusbar__item">
        <span className="statusbar__label">Personal</span>
        <span className="statusbar__value statusbar__value--money">
          ${Number(player.personalBalance).toLocaleString()}
        </span>
      </span>
      {player.company && (
        <>
          <span className="statusbar__sep" />
          <span className="statusbar__item">
            <span className="statusbar__label">Company</span>
            <span className="statusbar__value">{player.company.name}</span>
          </span>
          <span className="statusbar__sep" />
          <span className="statusbar__item">
            <span className="statusbar__label">Cash</span>
            <span className="statusbar__value statusbar__value--money">
              ${Number(player.company.balance).toLocaleString()}
            </span>
          </span>
          <span className="statusbar__sep" />
          <span className="statusbar__item">
            <span className="statusbar__label">Rep</span>
            <span className="statusbar__value">{player.company.reputation}</span>
          </span>
        </>
      )}
      {player.currentAirportIcao && (
        <>
          <span className="statusbar__sep" />
          <span className="statusbar__item">
            <span className="statusbar__label">At</span>
            <span className="statusbar__value">{player.currentAirportIcao}</span>
          </span>
        </>
      )}
      <span className="statusbar__spacer" />
      <span className="statusbar__item">
        <span className="statusbar__label">UTC</span>
        <span className="statusbar__value statusbar__value--mono">{utc}</span>
      </span>
      <span className="statusbar__sep" />
      <button className="statusbar__logout" onClick={onLogout} title="Log out">
        Log Out
      </button>
    </div>
  );
}

function utcNow() {
  return new Date().toUTCString().slice(17, 25);
}
