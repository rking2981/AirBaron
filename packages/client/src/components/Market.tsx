import React, { useState, useEffect } from "react";
import {
  fetchAircraftDefinitions,
  buyAircraft,
  type AircraftDefinition,
  type Company,
} from "../api";
import { AIRCRAFT_IMAGES } from "../aircraftImages";
import "./Market.css";

const CATEGORIES: { value: string; label: string }[] = [
  { value: "",             label: "All" },
  { value: "light_ga",    label: "Light GA" },
  { value: "heavy_ga",    label: "Heavy GA" },
  { value: "turboprop",   label: "Turboprop" },
  { value: "regional_jet", label: "Regional Jet" },
  { value: "airliner",    label: "Airliner" },
  { value: "helicopter",  label: "Helicopter" },
];

const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIES.filter((c) => c.value).map((c) => [c.value, c.label])
);

const SIM_BADGE: Record<string, string> = {
  msfs2020: "2020",
  msfs2024: "2024",
  both:     "Both",
};

const SHIPPING_FEES: Record<AircraftDefinition["category"], number> = {
  light_ga:    2500,
  heavy_ga:    8000,
  turboprop:   18000,
  regional_jet: 45000,
  airliner:    120000,
  helicopter:  25000,
};


interface Props {
  company: Company;
  onBalanceChange: (newBalance: number) => void;
}

interface DetailsModalProps {
  def: AircraftDefinition;
  company: Company;
  onBuy: (icao: string) => void;
  onClose: () => void;
  buying: boolean;
  error: string | null;
}

type DeliveryMethod = "ship" | "ferry";

function DetailsModal({ def, company, onBuy, onClose, buying, error }: DetailsModalProps) {
  const [delivery, setDelivery] = useState<DeliveryMethod | null>(null);
  const [icao, setIcao] = useState("");
  const [imgError, setImgError] = useState(false);

  const shippingFee = SHIPPING_FEES[def.category];
  const deliveryFee = delivery === "ship" ? shippingFee : 0;
  const totalCost   = def.newPrice + deliveryFee;
  const canAfford   = Number(company.balance) >= totalCost;

  const imageUrl = AIRCRAFT_IMAGES[`${def.manufacturer}|${def.model}`];

  const buyReady = canAfford && (
    delivery === "ferry" ||
    (delivery === "ship" && icao.trim().length >= 3)
  );

  function handleConfirm() {
    if (delivery === "ferry") {
      onBuy("KLBB");
    } else if (delivery === "ship" && icao.trim()) {
      onBuy(icao.trim());
    }
  }

  return (
    <div className="ac-modal__overlay" onClick={onClose}>
      <div className="ac-modal" onClick={(e) => e.stopPropagation()}>

        {imageUrl && !imgError && (
          <div className="ac-modal__image-wrap">
            <img
              className="ac-modal__image"
              src={imageUrl}
              alt={`${def.manufacturer} ${def.model}`}
              onError={() => setImgError(true)}
            />
          </div>
        )}

        <div className="ac-modal__header">
          <div>
            <div className="ac-modal__manufacturer">{def.manufacturer}</div>
            <div className="ac-modal__title">{def.model}</div>
            <div className="ac-modal__meta">
              <span className="ac-modal__category">{CATEGORY_LABEL[def.category] ?? def.category}</span>
              {def.icaoTypeCode && <span className="ac-modal__icao">{def.icaoTypeCode}</span>}
              {def.simSource && <span className="ac-modal__sim-badge">{SIM_BADGE[def.simSource] ?? def.simSource}</span>}
            </div>
          </div>
          <button className="ac-modal__close" onClick={onClose}>✕</button>
        </div>

        <div className="ac-modal__specs">
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Cruise Speed</span>
            <span className="ac-modal__spec-value">{def.cruiseSpeedKts} kts</span>
          </div>
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Range</span>
            <span className="ac-modal__spec-value">{def.rangeKm.toLocaleString()} km</span>
          </div>
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Passengers</span>
            <span className="ac-modal__spec-value">{def.passengerCapacity}</span>
          </div>
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Cargo Capacity</span>
            <span className="ac-modal__spec-value">{def.cargoCapacityKg.toLocaleString()} kg</span>
          </div>
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Fuel Burn</span>
            <span className="ac-modal__spec-value">{def.fuelBurnKgPerHour} kg/hr</span>
          </div>
          <div className="ac-modal__spec-group">
            <span className="ac-modal__spec-label">Min Runway</span>
            <span className="ac-modal__spec-value">{def.minRunwayLengthM.toLocaleString()} m</span>
          </div>
        </div>

        <div className="ac-modal__divider" />

        <div className="ac-modal__price-breakdown">
          <div className="ac-modal__price-row">
            <span className="ac-modal__price-label">Cost New</span>
            <span className="ac-modal__price-value">${def.newPrice.toLocaleString()}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="ac-modal__price-row ac-modal__price-row--sub">
              <span className="ac-modal__price-label">Delivery Fee</span>
              <span className="ac-modal__price-sub">+${deliveryFee.toLocaleString()}</span>
            </div>
          )}
          {delivery && (
            <div className="ac-modal__price-row ac-modal__price-row--total">
              <span className="ac-modal__price-label">Total</span>
              <span className={`ac-modal__price-total ${canAfford ? "" : "ac-modal__price-total--unaffordable"}`}>
                ${totalCost.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {!canAfford && delivery && (
          <p className="ac-modal__warn">
            Insufficient funds — company balance is ${Number(company.balance).toLocaleString()}
          </p>
        )}

        <div className="ac-modal__divider" />

        <div className="ac-modal__delivery-section">
          <span className="ac-modal__delivery-heading">Delivery Method</span>
          <div className="ac-modal__delivery-options">
            <button
              className={`ac-modal__delivery-opt ${delivery === "ship" ? "ac-modal__delivery-opt--active" : ""}`}
              onClick={() => setDelivery("ship")}
            >
              <span className="ac-modal__delivery-icon">📦</span>
              <span className="ac-modal__delivery-label">Shipping</span>
              <span className="ac-modal__delivery-desc">Delivered to your chosen airport</span>
              <span className="ac-modal__delivery-fee">+${shippingFee.toLocaleString()}</span>
            </button>
            <button
              className={`ac-modal__delivery-opt ${delivery === "ferry" ? "ac-modal__delivery-opt--active" : ""}`}
              onClick={() => setDelivery("ferry")}
            >
              <span className="ac-modal__delivery-icon">✈</span>
              <span className="ac-modal__delivery-label">Fly Home (Ferry)</span>
              <span className="ac-modal__delivery-desc">Collect from manufacturer yourself</span>
              <span className="ac-modal__delivery-fee ac-modal__delivery-fee--free">Free</span>
            </button>
          </div>
        </div>

        {delivery === "ship" && (
          <label className="ac-modal__airport-label">
            Delivery Airport (ICAO)
            <input
              className="ac-modal__airport-input"
              value={icao}
              onChange={(e) => setIcao(e.target.value.toUpperCase())}
              placeholder="e.g. EGLL"
              maxLength={4}
              autoFocus
            />
          </label>
        )}

        {delivery === "ferry" && (
          <p className="ac-modal__ferry-note">
            The aircraft will appear at the manufacturer's delivery airport. Fly it to your base to put it into service.
          </p>
        )}

        {error && <p className="ac-modal__error">{error}</p>}

        <div className="ac-modal__actions">
          <button className="ac-modal__btn ac-modal__btn--cancel" onClick={onClose}>
            Close
          </button>
          <button className="ac-modal__btn ac-modal__btn--lease" disabled title="Leasing coming soon">
            Lease Aircraft
          </button>
          <button
            className="ac-modal__btn ac-modal__btn--buy"
            disabled={!buyReady || buying}
            onClick={handleConfirm}
          >
            {buying ? "Purchasing…" : "Buy Aircraft"}
          </button>
        </div>

      </div>
    </div>
  );
}

export function Market({ company, onBalanceChange }: Props) {
  const [catalogue, setCatalogue] = useState<AircraftDefinition[]>([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AircraftDefinition | null>(null);
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAircraftDefinitions(category || undefined)
      .then(setCatalogue)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [category]);

  async function handleBuy(icao: string) {
    if (!selected) return;
    setBuying(true);
    setBuyError(null);
    try {
      const result = await buyAircraft(company.id, selected.id, icao);
      onBalanceChange(result.newBalance);
      setSelected(null);
      setToast(`${selected.manufacturer} ${selected.model} (${result.aircraft.registrationNumber}) purchased — based at ${icao}`);
      setTimeout(() => setToast(null), 4000);
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : "Purchase failed");
    } finally {
      setBuying(false);
    }
  }

  return (
    <div className="market">
      <div className="market__header">
        <h2>Aircraft Market</h2>
        <div className="market__filters">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              className={`market__filter-btn ${category === c.value ? "market__filter-btn--active" : ""}`}
              onClick={() => setCategory(c.value)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="market__status">Loading catalogue…</p>}
      {error && <p className="market__status market__status--error">{error}</p>}

      {!loading && !error && (
        <div className="market__scroll">
          <table className="market__table">
            <thead>
              <tr>
                <th>Aircraft</th>
                <th>Category</th>
                <th>Pax</th>
                <th>Cargo</th>
                <th>Range</th>
                <th>Speed</th>
                <th>Price</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {catalogue.map((def) => {
                const canAfford = Number(company.balance) >= def.newPrice;
                return (
                  <tr
                    key={def.id}
                    className={canAfford ? "" : "market__row--unaffordable"}
                    onClick={() => { setSelected(def); setBuyError(null); }}
                    style={{ cursor: "pointer" }}
                  >
                    <td>
                      <span className="market__manufacturer">{def.manufacturer}</span>
                      <span className="market__model">{def.model}</span>
                      {def.simSource && (
                        <span className="market__sim-badge">{SIM_BADGE[def.simSource] ?? def.simSource}</span>
                      )}
                    </td>
                    <td className="market__category">{CATEGORY_LABEL[def.category] ?? def.category}</td>
                    <td>{def.passengerCapacity}</td>
                    <td>{def.cargoCapacityKg.toLocaleString()} kg</td>
                    <td>{def.rangeKm.toLocaleString()} km</td>
                    <td>{def.cruiseSpeedKts} kts</td>
                    <td className={canAfford ? "market__price" : "market__price market__price--unaffordable"}>
                      ${def.newPrice.toLocaleString()}
                    </td>
                    <td>
                      <button
                        className="market__details-btn"
                        onClick={(e) => { e.stopPropagation(); setSelected(def); setBuyError(null); }}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <DetailsModal
          def={selected}
          company={company}
          onBuy={handleBuy}
          onClose={() => setSelected(null)}
          buying={buying}
          error={buyError}
        />
      )}

      {toast && <div className="market__toast">{toast}</div>}
    </div>
  );
}
