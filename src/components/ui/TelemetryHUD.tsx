import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Gauge, Timer } from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';

export const TelemetryHUD: React.FC = () => {
  const { aircraftState } = useAirplaneStore();
  const [expanded, setExpanded] = useState(false);
  const prevAirborneRef = useRef(aircraftState.isAirborne);
  const anchorRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);

  // Auto-collapse details when a new launch starts so the flight view stays clear
  useEffect(() => {
    if (!prevAirborneRef.current && aircraftState.isAirborne) {
      setExpanded(false);
    }
    prevAirborneRef.current = aircraftState.isAirborne;
  }, [aircraftState.isAirborne]);

  useEffect(() => {
    if (!expanded) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (anchorRef.current && target && !anchorRef.current.contains(target)) {
        setExpanded(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
        pillRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [expanded]);

  const speed = Math.hypot(...aircraftState.velocity);
  const kmh = speed * 3.6;
  const altitude = Math.max(0, aircraftState.position[1]);
  const distance = aircraftState.distanceFlown;
  const time = aircraftState.flightTime;
  const ld = aircraftState.lastLiftToDrag;
  const gForce = aircraftState.currentGForce;

  const statusKey = aircraftState.isAirborne
    ? 'airborne'
    : aircraftState.isLanded
    ? 'landed'
    : 'ready';
  const statusLabel = aircraftState.isAirborne
    ? 'AIRBORNE'
    : aircraftState.isLanded
    ? 'TOUCHDOWN'
    : 'READY';

  return (
    <div className="telemetry-hud-anchor" ref={anchorRef}>
      <button
        ref={pillRef}
        type="button"
        className="glass-panel telemetry-pill"
        aria-expanded={expanded}
        aria-controls="telemetry-detail-card"
        aria-label="Toggle detailed flight telemetry"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className={`telemetry-status-dot ${statusKey}`} aria-hidden="true" />
        <span className="telemetry-pill-item">{speed.toFixed(1)} m/s</span>
        <span className="telemetry-pill-sep" aria-hidden="true">·</span>
        <span className="telemetry-pill-item">Alt {altitude.toFixed(1)}m</span>
        <span className="telemetry-pill-sep" aria-hidden="true">·</span>
        <span className="telemetry-pill-item">Dist {distance.toFixed(1)}m</span>
        <span className="telemetry-pill-sep telemetry-pill-ld" aria-hidden="true">·</span>
        <span className="telemetry-pill-item telemetry-pill-ld">L/D {ld.toFixed(1)}</span>
        {expanded ? (
          <ChevronUp size={13} aria-hidden="true" />
        ) : (
          <ChevronDown size={13} aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div
          id="telemetry-detail-card"
          className="glass-panel telemetry-detail-card"
          role="region"
          aria-label="Detailed flight telemetry"
        >
          <div className="telemetry-detail-header">
            <div className="telemetry-detail-title">
              <Gauge size={15} color="#38bdf8" aria-hidden="true" />
              <span>Flight Telemetry</span>
            </div>
            <span className={`telemetry-status-badge ${statusKey}`}>{statusLabel}</span>
          </div>

          <div className="hud-grid">
            <div className="hud-metric">
              <div className="metric-label">Airspeed</div>
              <div className="metric-value">
                {speed.toFixed(1)}
                <span className="metric-unit">m/s</span>
              </div>
              <div className="metric-sub">{kmh.toFixed(0)} km/h</div>
            </div>

            <div className="hud-metric">
              <div className="metric-label">Altitude</div>
              <div className="metric-value">
                {altitude.toFixed(2)}
                <span className="metric-unit">m</span>
              </div>
              <div className="metric-sub">Max: {aircraftState.maxAltitude.toFixed(1)}m</div>
            </div>

            <div className="hud-metric">
              <div className="metric-label">Distance Flown</div>
              <div className="metric-value">
                {distance.toFixed(1)}
                <span className="metric-unit">m</span>
              </div>
              <div className="metric-sub">Arena Baseline</div>
            </div>

            <div className="hud-metric">
              <div className="metric-label">Glide Ratio (L/D)</div>
              <div className="metric-value" style={{ color: ld > 5 ? '#34d399' : '#f8fafc' }}>
                {ld.toFixed(1)}
                <span className="metric-unit">: 1</span>
              </div>
              <div className="metric-sub">G-Force: {gForce.toFixed(1)}G</div>
            </div>
          </div>

          <div className="telemetry-time-row">
            <div className="telemetry-time-label">
              <Timer size={12} aria-hidden="true" />
              <span>Flight Time:</span>
            </div>
            <span className="telemetry-time-value">{time.toFixed(2)}s</span>
          </div>
        </div>
      )}
    </div>
  );
};
