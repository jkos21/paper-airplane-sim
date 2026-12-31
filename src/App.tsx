import React, { useEffect, useState } from 'react';
import { Scissors, Send, Sliders, X } from 'lucide-react';
import { useAirplaneStore } from './state/useAirplaneStore';
import { FlightScene } from './components/canvas/FlightScene';
import { NavigationHeader } from './components/ui/NavigationHeader';
import { EditorPanel } from './components/ui/EditorPanel';
import { CreaseEditor2D } from './components/ui/CreaseEditor2D';
import { LaunchControls } from './components/ui/LaunchControls';
import { TelemetryHUD } from './components/ui/TelemetryHUD';
import { pingFeature } from './utils/featurePing';

function getInitialCompactViewport(): boolean {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(max-width: 820px)').matches;
  }
  return false;
}

export const App: React.FC = () => {
  const { mode, customFoldSteps, aircraftState, launchAirplane } = useAirplaneStore();
  const [creaseEditorOpen, setCreaseEditorOpen] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(getInitialCompactViewport);
  const [studioPanelOpen, setStudioPanelOpen] = useState<boolean>(() => !getInitialCompactViewport());
  const [aimOpen, setAimOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 820px)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsCompactViewport(e.matches);
    };
    setIsCompactViewport(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => {
      mq.removeEventListener('change', handleChange);
    };
  }, []);

  // Reset transient sheets when switching modes
  useEffect(() => {
    setAimOpen(false);
  }, [mode]);

  const bottomObstructionRatio = !isCompactViewport
    ? 0
    : mode === 'studio' && studioPanelOpen
    ? 0.15
    : mode === 'flight' && aimOpen && !aircraftState.isAirborne
    ? 0.24
    : 0;

  const openCreaseEditor = () => {
    setCreaseEditorOpen(true);
    pingFeature('crease-editor');
  };

  return (
    <div className="app-shell">
      {/* 1. 3D WebGL Three.js Canvas Scene */}
      <FlightScene bottomObstructionRatio={bottomObstructionRatio} />

      {/* 2. Compact Single-Row Top Navigation Bar */}
      <NavigationHeader />

      {/* 3. Studio Mode Overlays */}
      {mode === 'studio' && (
        <>
          <EditorPanel
            isOpen={studioPanelOpen}
            onClose={() => setStudioPanelOpen(false)}
            onOpenCreaseEditor={openCreaseEditor}
          />

          {/* Centered Single-Row Studio Bottom Dock Pill */}
          <div
            className="glass-panel bottom-dock-pill studio-dock-pill"
            role="toolbar"
            aria-label="Fold studio actions"
          >
            <button
              type="button"
              className={`action-btn pill-btn ${studioPanelOpen ? 'active' : ''}`}
              aria-expanded={studioPanelOpen}
              onClick={() => setStudioPanelOpen((v) => !v)}
            >
              {studioPanelOpen ? (
                <X size={14} aria-hidden="true" />
              ) : (
                <Sliders size={14} aria-hidden="true" />
              )}
              <span>{studioPanelOpen ? 'Done' : 'Design'}</span>
            </button>

            <button
              type="button"
              className="action-btn pill-btn crease-dock-btn"
              onClick={openCreaseEditor}
              aria-label="Open 2D Crease Pattern Editor"
            >
              <Scissors size={14} aria-hidden="true" />
              <span>
                Creases{customFoldSteps.length > 0 ? ` (${customFoldSteps.length})` : ''}
              </span>
            </button>

            <button
              type="button"
              className="launch-btn pill-launch-btn"
              onClick={() => {
                if (isCompactViewport) {
                  setStudioPanelOpen(false);
                }
                launchAirplane();
              }}
            >
              <Send size={15} aria-hidden="true" />
              <span>Test Fly</span>
            </button>
          </div>
        </>
      )}

      {/* 4. Flight Arena Mode Overlays */}
      {mode === 'flight' && (
        <>
          <TelemetryHUD />
          <LaunchControls aimOpen={aimOpen} onAimOpenChange={setAimOpen} />
        </>
      )}

      {/* 5. 2D Interactive Crease Line Drawing Modal (<dialog>) */}
      <CreaseEditor2D
        isOpen={creaseEditorOpen}
        onClose={() => setCreaseEditorOpen(false)}
      />
    </div>
  );
};

export default App;
