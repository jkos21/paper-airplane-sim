import React from 'react';
import {
  Send,
  Wrench,
  RotateCcw,
  Target,
  Layers,
  Activity,
  Compass,
} from 'lucide-react';
import { useAirplaneStore, AppMode } from '../../state/useAirplaneStore';

export const NavigationHeader: React.FC = () => {
  const {
    mode,
    setMode,
    visualToggles,
    toggleVisual,
    resetFlight,
    massProps,
  } = useAirplaneStore();

  const isStable = massProps.stabilityClass === 'Stable';
  const badgeClass =
    massProps.stabilityClass === 'Stable'
      ? 'stable'
      : massProps.stabilityClass === 'Neutral'
      ? 'neutral'
      : 'unstable';

  return (
    <header className="glass-panel nav-header">
      {/* 1. Branding & Static Margin Badge */}
      <div className="brand-section">
        <div className="brand-icon">
          <Send size={18} style={{ transform: 'rotate(45deg)', marginLeft: '-2px' }} />
        </div>
        <div>
          <div className="brand-title">FoldStudio 3D</div>
          <div className="brand-subtitle">Aerodynamic Paper Simulator</div>
        </div>

        {/* Real-time Stability Badge */}
        <div style={{ marginLeft: '12px' }}>
          <span className={`stability-badge ${badgeClass}`} title="Static Margin: x_NP - x_CG">
            ● {massProps.stabilityClass} (Δx {(massProps.staticMargin * 100).toFixed(1)}cm)
          </span>
        </div>
      </div>

      {/* 2. Mode Switcher (Studio vs Flight) */}
      <div className="mode-switch-group">
        <button
          className={`mode-btn ${mode === 'studio' ? 'active' : ''}`}
          onClick={() => setMode('studio')}
        >
          <Wrench size={14} />
          Studio & Folds
        </button>
        <button
          className={`mode-btn ${mode === 'flight' ? 'active' : ''}`}
          onClick={() => setMode('flight')}
        >
          <Send size={14} />
          Flight Arena
        </button>
      </div>

      {/* 3. Viewport Visual Toggles */}
      <div className="header-actions">
        {/* Center of Mass (CG) Toggle */}
        <button
          className={`action-btn ${visualToggles.showCG ? 'active' : ''}`}
          onClick={() => toggleVisual('showCG')}
          title="Toggle Center of Mass (CG) Yellow/Black Indicator"
        >
          <Compass size={14} />
          <span>CG Marker</span>
        </button>

        {/* Neutral Point (NP) Toggle */}
        <button
          className={`action-btn ${visualToggles.showNeutralPoint ? 'active' : ''}`}
          onClick={() => toggleVisual('showNeutralPoint')}
          title="Toggle Aerodynamic Neutral Point (NP) Indicator"
        >
          <Target size={14} />
          <span>Neutral Point</span>
        </button>

        {/* Crease Lines Toggle */}
        <button
          className={`action-btn ${visualToggles.showCreases ? 'active' : ''}`}
          onClick={() => toggleVisual('showCreases')}
          title="Toggle 3D Fold Crease Outlines"
        >
          <Layers size={14} />
          <span>Creases</span>
        </button>

        {/* Flight Trajectory Ribbon Toggle */}
        <button
          className={`action-btn ${visualToggles.showRibbon ? 'active' : ''}`}
          onClick={() => toggleVisual('showRibbon')}
          title="Toggle 3D Speed-Colored Trajectory Trail"
        >
          <Activity size={14} />
          <span>Trajectory</span>
        </button>

        {/* Reset Button */}
        <button
          className="action-btn"
          onClick={() => resetFlight()}
          title="Reset Airplane to Launch Pad"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </div>
    </header>
  );
};
