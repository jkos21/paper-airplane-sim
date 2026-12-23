import React from 'react';
import {
  Compass,
  Eye,
  Camera,
  Rotate3d,
  Navigation,
  Gauge,
  ArrowUpRight,
  Timer,
  Ruler,
} from 'lucide-react';
import { useAirplaneStore, CameraMode } from '../../state/useAirplaneStore';

export const TelemetryHUD: React.FC = () => {
  const {
    aircraftState,
    cameraMode,
    setCameraMode,
  } = useAirplaneStore();

  const speed = Math.hypot(...aircraftState.velocity);
  const kmh = speed * 3.6;
  const altitude = Math.max(0, aircraftState.position[1]);
  const distance = aircraftState.distanceFlown;
  const time = aircraftState.flightTime;
  const ld = aircraftState.lastLiftToDrag;
  const gForce = aircraftState.currentGForce;

  const cameraOptions: { id: CameraMode; label: string; icon: React.ReactNode }[] = [
    { id: 'chase', label: 'Chase Cam', icon: <Eye size={13} /> },
    { id: 'cockpit', label: 'Cockpit FP', icon: <Navigation size={13} /> },
    { id: 'spotter', label: 'Spotter', icon: <Camera size={13} /> },
    { id: 'orbit', label: 'Free Orbit', icon: <Rotate3d size={13} /> },
  ];

  return (
    <div className="glass-panel telemetry-hud">
      {/* Flight Status Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Gauge size={16} color="#38bdf8" />
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>
            Flight Telemetry HUD
          </span>
        </div>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '4px',
            background: aircraftState.isAirborne
              ? 'rgba(16, 185, 129, 0.2)'
              : aircraftState.isLanded
              ? 'rgba(245, 158, 11, 0.2)'
              : 'rgba(255, 255, 255, 0.1)',
            color: aircraftState.isAirborne
              ? '#34d399'
              : aircraftState.isLanded
              ? '#fbbf24'
              : '#94a3b8',
          }}
        >
          {aircraftState.isAirborne
            ? 'AIRBORNE'
            : aircraftState.isLanded
            ? 'TOUCHDOWN'
            : 'READY'}
        </span>
      </div>

      {/* 2x2 Telemetry Metric Cards */}
      <div className="hud-grid">
        {/* Airspeed */}
        <div className="hud-metric">
          <div className="metric-label">Airspeed</div>
          <div className="metric-value">
            {speed.toFixed(1)}
            <span className="metric-unit">m/s</span>
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
            {kmh.toFixed(0)} km/h
          </div>
        </div>

        {/* Altitude */}
        <div className="hud-metric">
          <div className="metric-label">Altitude</div>
          <div className="metric-value">
            {altitude.toFixed(2)}
            <span className="metric-unit">m</span>
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
            Max: {aircraftState.maxAltitude.toFixed(1)}m
          </div>
        </div>

        {/* Distance Flown */}
        <div className="hud-metric">
          <div className="metric-label">Distance Flown</div>
          <div className="metric-value">
            {distance.toFixed(1)}
            <span className="metric-unit">m</span>
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
            Arena Baseline
          </div>
        </div>

        {/* Glide Ratio L/D */}
        <div className="hud-metric">
          <div className="metric-label">Glide Ratio (L/D)</div>
          <div className="metric-value" style={{ color: ld > 5 ? '#34d399' : '#f8fafc' }}>
            {ld.toFixed(1)}
            <span className="metric-unit">: 1</span>
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
            G-Force: {gForce.toFixed(1)}G
          </div>
        </div>
      </div>

      {/* Flight Duration Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          color: 'var(--text-muted)',
          background: 'rgba(0,0,0,0.2)',
          padding: '6px 10px',
          borderRadius: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Timer size={12} />
          <span>Flight Time:</span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#fff' }}>
          {time.toFixed(2)}s
        </span>
      </div>

      {/* Camera Mode Selector */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
          Camera View
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {cameraOptions.map((opt) => (
            <button
              key={opt.id}
              className={`action-btn ${cameraMode === opt.id ? 'active' : ''}`}
              onClick={() => setCameraMode(opt.id)}
              style={{ justifyContent: 'center' }}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
