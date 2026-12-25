import React, { useRef, useState } from 'react';
import { Send, RotateCcw, ChevronUp, ChevronDown, Sliders } from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';

export const LaunchControls: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [draggingPad, setDraggingPad] = useState(false);
  const padRef = useRef<HTMLDivElement>(null);

  const {
    launchParams,
    updateLaunchParams,
    launchAirplane,
    resetFlight,
    aircraftState,
  } = useAirplaneStore();

  const isAirborne = aircraftState.isAirborne;
  const isLanded = aircraftState.isLanded;

  // Map slingshot drag vector into velocity (2-15 m/s), yaw (-45..+45 deg), and pitch (-20..+30 deg)
  const applyPadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(1, Math.min(rect.width, rect.height) * 0.45);
    const dx = Math.max(-maxR, Math.min(maxR, e.clientX - cx));
    const dy = Math.max(-maxR, Math.min(maxR, e.clientY - cy));

    const pullFrac = Math.min(1, Math.hypot(dx, dy) / maxR);
    const velocity = Math.round((2 + pullFrac * 13) * 2) / 2;
    const yaw = Math.round((-dx / maxR) * 45);
    const pitch = Math.round((dy / maxR) * 25 + 5);
    updateLaunchParams({
      velocity: Math.max(2, Math.min(15, velocity)),
      yaw: Math.max(-45, Math.min(45, yaw)),
      pitch: Math.max(-20, Math.min(30, pitch)),
    });
  };

  // Visual indicator of current pull-back handle on the slingshot pad
  const normPull = (launchParams.velocity - 2) / 13;
  const handleX = 50 - (launchParams.yaw / 45) * 38;
  const handleY = 50 + Math.max(-40, Math.min(40, ((launchParams.pitch - 5) / 25) * 38));

  return (
    <div className="glass-panel launch-dock">
      {/* Expandable Slingshot Launch Parameters Drawer */}
      {expanded && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {/* Interactive Slingshot Pull Pad */}
          <div
            ref={padRef}
            className="slingshot-pad"
            role="application"
            aria-label="Slingshot launch aim pad — drag back to set speed, pitch, and yaw"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setDraggingPad(true);
              applyPadPointer(e);
            }}
            onPointerMove={(e) => {
              if (!draggingPad) return;
              applyPadPointer(e);
            }}
            onPointerUp={(e) => {
              setDraggingPad(false);
              if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => setDraggingPad(false)}
          >
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
              <line x1="50" y1="50" x2={handleX} y2={handleY} stroke="#38bdf8" strokeWidth="2" />
              <circle cx="50" cy="50" r="3.5" fill="#94a3b8" />
              <circle
                cx={handleX}
                cy={handleY}
                r={5 + normPull * 2.5}
                fill={draggingPad ? '#38bdf8' : '#2563eb'}
                stroke="#f8fafc"
                strokeWidth="1.5"
              />
            </svg>
            <span className="slingshot-pad-hint">
              Drag to aim ({launchParams.velocity.toFixed(1)} m/s • {launchParams.pitch.toFixed(0)}° pitch • {launchParams.yaw.toFixed(0)}° yaw)
            </span>
          </div>

          {/* Velocity Slider */}
          <div className="control-group">
            <div className="control-header">
              <label htmlFor="launch-velocity">Throw Speed</label>
              <span className="control-value">{launchParams.velocity.toFixed(1)} m/s</span>
            </div>
            <input
              id="launch-velocity"
              type="range"
              min="2"
              max="15"
              step="0.5"
              value={launchParams.velocity}
              onChange={(e) => updateLaunchParams({ velocity: parseFloat(e.target.value) })}
            />
          </div>

          {/* Pitch Angle */}
          <div className="control-group">
            <div className="control-header">
              <label htmlFor="launch-pitch">Launch Pitch Angle</label>
              <span className="control-value">{launchParams.pitch.toFixed(1)}°</span>
            </div>
            <input
              id="launch-pitch"
              type="range"
              min="-20"
              max="30"
              step="1"
              value={launchParams.pitch}
              onChange={(e) => updateLaunchParams({ pitch: parseFloat(e.target.value) })}
            />
          </div>

          {/* Roll Bank Angle */}
          <div className="control-group">
            <div className="control-header">
              <label htmlFor="launch-roll">Launch Bank / Roll</label>
              <span className="control-value">{launchParams.roll.toFixed(1)}°</span>
            </div>
            <input
              id="launch-roll"
              type="range"
              min="-30"
              max="30"
              step="1"
              value={launchParams.roll}
              onChange={(e) => updateLaunchParams({ roll: parseFloat(e.target.value) })}
            />
          </div>

          {/* Yaw Heading */}
          <div className="control-group">
            <div className="control-header">
              <label htmlFor="launch-yaw">Launch Heading / Yaw</label>
              <span className="control-value">{launchParams.yaw.toFixed(1)}°</span>
            </div>
            <input
              id="launch-yaw"
              type="range"
              min="-45"
              max="45"
              step="1"
              value={launchParams.yaw}
              onChange={(e) => updateLaunchParams({ yaw: parseFloat(e.target.value) })}
            />
          </div>

          {/* Release Height */}
          <div className="control-group">
            <div className="control-header">
              <label htmlFor="launch-height">Release Height</label>
              <span className="control-value">{launchParams.height.toFixed(1)} m</span>
            </div>
            <input
              id="launch-height"
              type="range"
              min="1.0"
              max="3.0"
              step="0.1"
              value={launchParams.height}
              onChange={(e) => updateLaunchParams({ height: parseFloat(e.target.value) })}
            />
          </div>
        </div>
      )}

      {/* Main Bottom Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="action-btn"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          title="Adjust slingshot angle and throw speed"
        >
          <Sliders size={13} aria-hidden="true" />
          <span>Launch Angles</span>
          {expanded ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronUp size={13} aria-hidden="true" />}
        </button>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {isAirborne || isLanded ? (
            <button
              type="button"
              className="action-btn"
              onClick={() => resetFlight()}
              title="Reset plane to launch line"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset Pad</span>
            </button>
          ) : null}

          <button
            type="button"
            className={`launch-btn ${isLanded ? 'landed' : ''}`}
            onClick={() => launchAirplane()}
          >
            <Send size={16} aria-hidden="true" />
            <span>{isAirborne ? 'Relaunch' : isLanded ? 'Launch Again' : 'LAUNCH PLANE'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
