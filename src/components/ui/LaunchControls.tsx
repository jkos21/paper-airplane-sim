import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  RotateCcw,
  Sliders,
  Eye,
  Camera,
  Rotate3d,
  Navigation,
  ChevronUp,
  X,
} from 'lucide-react';
import { CameraMode, useAirplaneStore } from '../../state/useAirplaneStore';

interface LaunchControlsProps {
  aimOpen: boolean;
  onAimOpenChange: (open: boolean) => void;
}

export const LaunchControls: React.FC<LaunchControlsProps> = ({
  aimOpen,
  onAimOpenChange,
}) => {
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [draggingPad, setDraggingPad] = useState(false);
  const padRef = useRef<HTMLDivElement>(null);
  const dockRootRef = useRef<HTMLDivElement>(null);
  const cameraTriggerRef = useRef<HTMLButtonElement>(null);
  const aimTriggerRef = useRef<HTMLButtonElement>(null);

  const {
    launchParams,
    updateLaunchParams,
    launchAirplane,
    resetFlight,
    aircraftState,
    cameraMode,
    setCameraMode,
  } = useAirplaneStore();

  const isAirborne = aircraftState.isAirborne;
  const isLanded = aircraftState.isLanded;

  // Close transient menus/sheets whenever the plane launches
  useEffect(() => {
    if (isAirborne) {
      setCameraMenuOpen(false);
      onAimOpenChange(false);
    }
  }, [isAirborne, onAimOpenChange]);

  // Dismiss camera popover or aim sheet on outside pointerdown or Escape
  useEffect(() => {
    if (!cameraMenuOpen && !aimOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (dockRootRef.current && target && !dockRootRef.current.contains(target)) {
        setCameraMenuOpen(false);
        onAimOpenChange(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cameraMenuOpen) {
          setCameraMenuOpen(false);
          cameraTriggerRef.current?.focus();
        } else if (aimOpen) {
          onAimOpenChange(false);
          aimTriggerRef.current?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [cameraMenuOpen, aimOpen, onAimOpenChange]);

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

  const cameraOptions: {
    id: CameraMode;
    shortLabel: string;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'chase', shortLabel: 'Chase', label: 'Chase Cam', icon: <Eye size={14} aria-hidden="true" /> },
    { id: 'cockpit', shortLabel: 'Cockpit', label: 'Cockpit FP', icon: <Navigation size={14} aria-hidden="true" /> },
    { id: 'spotter', shortLabel: 'Spotter', label: 'Spotter', icon: <Camera size={14} aria-hidden="true" /> },
    { id: 'orbit', shortLabel: 'Orbit', label: 'Free Orbit', icon: <Rotate3d size={14} aria-hidden="true" /> },
  ];

  const activeCamera = cameraOptions.find((opt) => opt.id === cameraMode) ?? cameraOptions[0];

  // Visual indicator of current pull-back handle on the slingshot pad
  const normPull = (launchParams.velocity - 2) / 13;
  const handleX = 50 - (launchParams.yaw / 45) * 38;
  const handleY = 50 + Math.max(-40, Math.min(40, ((launchParams.pitch - 5) / 25) * 38));

  return (
    <div ref={dockRootRef} className="flight-dock-layer">
      {/* On-Demand Slingshot & Throw Parameters Sheet */}
      {aimOpen && !isAirborne && (
        <div
          id="launch-aim-sheet"
          className="glass-panel aim-sheet"
          role="region"
          aria-label="Throw and aim parameters"
        >
          <div className="aim-sheet-header">
            <span className="aim-sheet-title">
              Throw &amp; Aim ({launchParams.velocity.toFixed(1)} m/s • {launchParams.pitch.toFixed(0)}° • {launchParams.yaw.toFixed(0)}°)
            </span>
            <button
              type="button"
              className="panel-close-btn"
              aria-label="Close aim controls"
              onClick={() => onAimOpenChange(false)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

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
              <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <line x1="50" y1="50" x2={handleX} y2={handleY} stroke="#38bdf8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="slingshot-origin-dot" aria-hidden="true" />
            <span
              className={`slingshot-handle ${draggingPad ? 'dragging' : ''}`}
              style={{
                left: `${handleX}%`,
                top: `${handleY}%`,
                width: `${14 + normPull * 6}px`,
                height: `${14 + normPull * 6}px`,
              }}
              aria-hidden="true"
            />
            <span className="slingshot-pad-hint">Drag back to aim speed, pitch &amp; yaw</span>
          </div>

          <div className="aim-sliders-grid">
            <div className="control-group">
              <div className="control-header">
                <label htmlFor="launch-velocity">Speed</label>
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

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="launch-height">Height</label>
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

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="launch-pitch">Pitch</label>
                <span className="control-value">{launchParams.pitch.toFixed(0)}°</span>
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

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="launch-yaw">Yaw</label>
                <span className="control-value">{launchParams.yaw.toFixed(0)}°</span>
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

            <div className="control-group aim-slider-span">
              <div className="control-header">
                <label htmlFor="launch-roll">Bank / Roll</label>
                <span className="control-value">{launchParams.roll.toFixed(0)}°</span>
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
          </div>
        </div>
      )}

      {/* Unified Single-Row Floating Bottom Pill */}
      <div
        className="glass-panel bottom-dock-pill flight-dock-pill"
        role="toolbar"
        aria-label="Flight controls"
      >
        {/* Camera Picker */}
        <div className="camera-picker-anchor">
          <button
            ref={cameraTriggerRef}
            type="button"
            className={`action-btn pill-btn ${cameraMenuOpen ? 'active' : ''}`}
            aria-expanded={cameraMenuOpen}
            aria-haspopup="true"
            aria-controls="camera-picker-popover"
            aria-label={`Camera view: ${activeCamera.label}`}
            onClick={() => {
              const next = !cameraMenuOpen;
              setCameraMenuOpen(next);
              if (next) onAimOpenChange(false);
            }}
          >
            {activeCamera.icon}
            <span>{activeCamera.shortLabel}</span>
            <ChevronUp size={13} aria-hidden="true" />
          </button>

          {cameraMenuOpen && (
            <div
              id="camera-picker-popover"
              className="glass-panel floating-popover camera-popover"
              role="menu"
              aria-label="Select camera view"
            >
              {cameraOptions.map((opt) => {
                const isSelected = cameraMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    className={`popover-toggle-row ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setCameraMode(opt.id);
                      setCameraMenuOpen(false);
                    }}
                  >
                    <span className="popover-toggle-main">
                      {opt.icon}
                      <span>{opt.label}</span>
                    </span>
                    {isSelected && <span className="popover-state-pill on">Active</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Aim / Slingshot Toggle (only when on the launch pad or landed) */}
        {!isAirborne && (
          <button
            ref={aimTriggerRef}
            type="button"
            className={`action-btn pill-btn ${aimOpen ? 'active' : ''}`}
            aria-expanded={aimOpen}
            aria-controls="launch-aim-sheet"
            onClick={() => {
              const next = !aimOpen;
              onAimOpenChange(next);
              if (next) setCameraMenuOpen(false);
            }}
          >
            <Sliders size={14} aria-hidden="true" />
            <span>{aimOpen ? 'Done' : 'Aim'}</span>
          </button>
        )}

        {/* Reset Pad Icon Button */}
        {(isAirborne || isLanded) && (
          <button
            type="button"
            className="action-btn pill-icon-btn"
            onClick={() => resetFlight()}
            aria-label="Reset airplane to launch pad"
            title="Reset to launch pad"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        )}

        {/* Primary Launch / Relaunch CTA */}
        <button
          type="button"
          className={`launch-btn pill-launch-btn ${isLanded ? 'landed' : ''}`}
          onClick={() => {
            onAimOpenChange(false);
            setCameraMenuOpen(false);
            launchAirplane();
          }}
        >
          <Send size={15} aria-hidden="true" />
          <span>{isAirborne ? 'Relaunch' : isLanded ? 'Fly Again' : 'Launch'}</span>
        </button>
      </div>
    </div>
  );
};
