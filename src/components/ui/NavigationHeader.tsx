import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Wrench,
  RotateCcw,
  Target,
  Layers,
  Activity,
  Compass,
} from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';

export const NavigationHeader: React.FC = () => {
  const {
    mode,
    setMode,
    visualToggles,
    toggleVisual,
    resetFlight,
    massProps,
  } = useAirplaneStore();

  const [overlaysOpen, setOverlaysOpen] = useState(false);
  const popoverAnchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const badgeClass =
    massProps.stabilityClass === 'Stable'
      ? 'stable'
      : massProps.stabilityClass === 'Neutral'
      ? 'neutral'
      : 'unstable';

  const activeOverlayCount = [
    visualToggles.showCG,
    visualToggles.showNeutralPoint,
    visualToggles.showCreases,
    visualToggles.showRibbon,
  ].filter(Boolean).length;

  useEffect(() => {
    setOverlaysOpen(false);
  }, [mode]);

  useEffect(() => {
    if (!overlaysOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (popoverAnchorRef.current && target && !popoverAnchorRef.current.contains(target)) {
        setOverlaysOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverlaysOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [overlaysOpen]);

  const marginCm = (massProps.staticMargin * 100).toFixed(1);
  const signedMarginCm = `${massProps.staticMargin >= 0 ? '+' : ''}${marginCm}`;
  const stabilityDescription = `${massProps.stabilityClass} (Static Margin Δx ${marginCm} cm)`;

  const overlayItems: {
    key: 'showCG' | 'showNeutralPoint' | 'showCreases' | 'showRibbon';
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: 'showCG', label: 'Center of Mass (CG)', icon: <Compass size={15} aria-hidden="true" /> },
    { key: 'showNeutralPoint', label: 'Neutral Point (NP)', icon: <Target size={15} aria-hidden="true" /> },
    { key: 'showCreases', label: '3D Fold Creases', icon: <Layers size={15} aria-hidden="true" /> },
    { key: 'showRibbon', label: 'Trajectory Trail', icon: <Activity size={15} aria-hidden="true" /> },
  ];

  return (
    <header className="glass-panel nav-header">
      {/* 1. Branding & Compact Mode Switcher */}
      <div className="nav-brand-mode">
        <div className="brand-icon" aria-hidden="true">
          <Send size={16} style={{ transform: 'rotate(45deg)', marginLeft: '-2px' }} />
        </div>
        <div className="brand-copy">
          <div className="brand-title">FoldStudio 3D</div>
        </div>

        <div className="mode-switch-group" role="group" aria-label="Workspace mode">
          <button
            type="button"
            className={`mode-btn ${mode === 'studio' ? 'active' : ''}`}
            aria-pressed={mode === 'studio'}
            onClick={() => setMode('studio')}
          >
            <Wrench size={14} aria-hidden="true" />
            <span className="label-desktop">Studio &amp; Folds</span>
            <span className="label-mobile">Studio</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'flight' ? 'active' : ''}`}
            aria-pressed={mode === 'flight'}
            onClick={() => setMode('flight')}
          >
            <Send size={14} aria-hidden="true" />
            <span className="label-desktop">Flight Arena</span>
            <span className="label-mobile">Flight</span>
          </button>
        </div>
      </div>

      {/* 2. Trailing Stability Indicator & Overlays Popover */}
      <div className="nav-trailing">
        <span
          className={`stability-badge ${badgeClass}`}
          title={stabilityDescription}
          aria-label={stabilityDescription}
        >
          <span className="label-desktop">
            ● {massProps.stabilityClass} (Δx {marginCm}cm)
          </span>
          <span className="label-mobile">● {signedMarginCm}cm</span>
        </span>

        <div className="nav-popover-anchor" ref={popoverAnchorRef}>
          <button
            ref={triggerRef}
            type="button"
            className={`action-btn nav-overlays-trigger ${overlaysOpen ? 'active' : ''}`}
            aria-expanded={overlaysOpen}
            aria-haspopup="true"
            aria-controls="overlays-popover"
            aria-label="Viewport overlays and helpers"
            onClick={() => setOverlaysOpen((v) => !v)}
          >
            <Layers size={15} aria-hidden="true" />
            <span className="label-desktop">Overlays</span>
            <span className="pill-count-badge" aria-hidden="true">
              {activeOverlayCount}
            </span>
          </button>

          {overlaysOpen && (
            <div
              id="overlays-popover"
              className="glass-panel floating-popover overlays-popover"
              role="region"
              aria-label="Viewport overlays"
            >
              <div className="popover-section-label">Viewport Overlays</div>
              <div className="popover-toggle-list">
                {overlayItems.map((item) => {
                  const isActive = visualToggles[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`popover-toggle-row ${isActive ? 'active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => toggleVisual(item.key)}
                    >
                      <span className="popover-toggle-main">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      <span className={`popover-state-pill ${isActive ? 'on' : ''}`}>
                        {isActive ? 'On' : 'Off'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="popover-divider" />

              <button
                type="button"
                className="popover-toggle-row popover-action-row"
                onClick={() => {
                  resetFlight();
                  setOverlaysOpen(false);
                }}
              >
                <span className="popover-toggle-main">
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Reset to Launch Pad</span>
                </span>
              </button>

              <div className="popover-divider" />
              <a
                href="https://kosterman.com/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="popover-toggle-row popover-action-row"
                style={{ textDecoration: 'none' }}
              >
                <span>Privacy Notice ↗</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
