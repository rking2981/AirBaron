import React from "react";
import type { NavSection } from "./shell/TopNav";
import "./Office.css";

interface Tile {
  id: NavSection;
  title: string;
  subtitle: string;
  image: string;
  size: "large" | "small";
}

const TILES: Tile[] = [
  {
    id: "cargo-ops",
    title: "Cargo Jobs",
    subtitle: "Overview Map & Available Jobs",
    image: "https://images.unsplash.com/photo-1774698078446-59299e016718?fm=jpg&q=80&w=1600&auto=format&fit=crop",
    size: "large",
  },
  {
    id: "pax-ops",
    title: "Passenger Ops",
    subtitle: "Scheduled Passenger Flights",
    image: "https://images.unsplash.com/photo-1538362333531-6b503aaf6115?fm=jpg&q=80&w=1600&auto=format&fit=crop",
    size: "large",
  },
  {
    id: "bases",
    title: "Company Bases",
    subtitle: "Open and Manage Locations",
    image: "https://images.unsplash.com/photo-1678116984484-5d1032b75951?fm=jpg&q=80&w=900&auto=format&fit=crop",
    size: "small",
  },
  {
    id: "fleet",
    title: "Fleet Aircraft",
    subtitle: "Manage and Repair your Aircraft",
    image: "https://images.unsplash.com/photo-1767491629923-009ffdc395d8?fm=jpg&q=80&w=900&auto=format&fit=crop",
    size: "small",
  },
  {
    id: "market",
    title: "Marketplace",
    subtitle: "Buy, Sell and Lease Aircraft",
    image: "https://plus.unsplash.com/premium_photo-1661963560267-da3f70a3f84f?fm=jpg&q=80&w=900&auto=format&fit=crop",
    size: "small",
  },
];

interface Props {
  onNavigate: (section: NavSection) => void;
  companyName?: string;
}

export function Office({ onNavigate, companyName }: Props) {
  return (
    <div className="office">
      <div className="office__grid">
        {TILES.map((tile) => (
          <button
            key={tile.id}
            className={`office__tile office__tile--${tile.size}`}
            style={{ backgroundImage: `url(${tile.image})` }}
            onClick={() => onNavigate(tile.id)}
          >
            <div className="office__tile-overlay" />
            <div className="office__tile-content">
              <span className="office__tile-arrow">›</span>
              <div>
                <div className="office__tile-title">{tile.title}</div>
                <div className="office__tile-sub">{tile.subtitle}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
