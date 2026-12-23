import React, { useState } from 'react';
import { Send, RotateCcw, ChevronUp, ChevronDown, Sliders } from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';

export const LaunchControls: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  const {
    launchParams,
    updateLaunchParams,
    launchAirplane,
    resetFlight,
    aircraftState,
  } = useAirplaneStore();

  const isAirborne = aircraftState.isAirborne;
  const isLanded = aircraftState.isLanded;

  return (
    <div
      className="glass-panel launch-dock"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        minWidth: '380px',
      }}
    >
      {/* Expandable Slingshot Launch Parameters Drawer */}
      {expanded && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {/* Velocity Slider */}
          <div className="control-group">
            <div className="control-header">
              <span>Throw Speed</span>
              <span className="control-value">{launchParams.velocity.toFixed(1)} m/s</span>
            </div>
            <input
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
              <span>Launch Pitch Angle</span>
              <span className="control-value">{launchParams.pitch.toFixed(1)}°</span>
            </div>
            <input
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
              <span>Launch Bank / Roll</span>
              <span className="control-value">{launchParams.roll.toFixed(1)}°</span>
            </div>
            <input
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
              <span>Launch Heading / Yaw</span>
              <span className="control-value">{launchParams.yaw.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min="-45"
              max="45"
              step="1"
              value={launchParams.yaw}
              onChange={(e) => updateLaunchParams({ yaw: parseFloat(e.target.value) })}
            />
          </div>
        </div>
      )}

      {/* Main Bottom Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', justifyContent: 'space-between' }}>
        <button
          className="action-btn"
          onClick={() => setExpanded(!expanded)}
          title="Adjust slingshot angle and throw speed"
        >
          <Sliders size={13} />
          <span>Launch Angles</span>
          {expanded ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>

        <div style={{ display: 'flex', gap: '8px' }}>
          {isAirborne || isLanded ? (
            <button
              className="action-btn"
              onClick={() => resetFlight()}
              title="Reset plane to launch line"
            >
              <RotateCcw size={14} />
              <span>Reset Pad</span>
            </button>
          ) : null}

          <button
            className={`launch-btn ${isLanded ? 'landed' : ''}`}
            onClick={() => launchAirplane()}
          >
            <Send size={16} />
            <span>{isAirborne ? 'Relaunch' : isLanded ? 'Launch Again' : 'LAUNCH PLANE'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
