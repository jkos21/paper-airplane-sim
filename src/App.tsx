import React, { useState } from 'react';
import { Scissors } from 'lucide-react';
import { useAirplaneStore } from './state/useAirplaneStore';
import { FlightScene } from './components/canvas/FlightScene';
import { NavigationHeader } from './components/ui/NavigationHeader';
import { EditorPanel } from './components/ui/EditorPanel';
import { CreaseEditor2D } from './components/ui/CreaseEditor2D';
import { LaunchControls } from './components/ui/LaunchControls';
import { TelemetryHUD } from './components/ui/TelemetryHUD';

export const App: React.FC = () => {
  const { mode, customFoldSteps } = useAirplaneStore();
  const [creaseEditorOpen, setCreaseEditorOpen] = useState(false);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100dvh', overflow: 'hidden' }}>
      {/* 1. 3D WebGL Three.js Canvas Scene */}
      <FlightScene />

      {/* 2. Top Header Navigation */}
      <NavigationHeader />

      {/* 3. Studio Mode Panels */}
      {mode === 'studio' && (
        <>
          <EditorPanel onOpenCreaseEditor={() => setCreaseEditorOpen(true)} />

          {/* Floating Desktop Button for 2D Crease Line Canvas Editor */}
          <div className="crease-floating-trigger">
            <button
              type="button"
              className="action-btn"
              onClick={() => setCreaseEditorOpen(true)}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(16px)',
                padding: '10px 14px',
                fontSize: '12.5px',
                borderColor: 'rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
                boxShadow: '0 4px 15px rgba(0,0,0,0.4)',
              }}
            >
              <Scissors size={15} aria-hidden="true" />
              <span>
                2D Crease Editor
                {customFoldSteps.length > 0 ? ` (${customFoldSteps.length})` : ''}
              </span>
            </button>
          </div>

          {/* Bottom Launch Button Dock for quick test-launch */}
          <LaunchControls />
        </>
      )}

      {/* 4. Flight Arena Mode Overlays */}
      {mode === 'flight' && (
        <>
          <TelemetryHUD />
          <LaunchControls />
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
