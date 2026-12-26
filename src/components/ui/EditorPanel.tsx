import React, { useState } from 'react';
import {
  Sliders,
  FileText,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Scissors,
  Layers,
  Gauge,
  X,
} from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { ALL_PRESETS } from '../../core/folding/presets';
import { PAPER_PRESETS } from '../../core/paper/paperTypes';
import { STABILITY_MARGIN_THRESHOLD } from '../../core/paper/massCalculator';

type EditorTab = 'presets' | 'sliders' | 'paper' | 'steps' | 'specs';

interface EditorPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCreaseEditor?: () => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  isOpen,
  onClose,
  onOpenCreaseEditor,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('sliders');

  const {
    presetId,
    setPreset,
    activePreset,
    params,
    updateParams,
    paper,
    setPaper,
    selectPaperPreset,
    foldProgress,
    setFoldProgress,
    activeStepIndex,
    setActiveStepIndex,
    massProps,
    customFoldSteps,
  } = useAirplaneStore();

  if (!isOpen) {
    return null;
  }

  const steps = activePreset.foldSteps;
  const currentStep = steps[activeStepIndex] || steps[0];

  const marginColor =
    massProps.staticMargin > STABILITY_MARGIN_THRESHOLD
      ? '#34d399'
      : massProps.staticMargin >= -STABILITY_MARGIN_THRESHOLD
      ? '#fbbf24'
      : '#f87171';

  const swatchLabels: Record<string, string> = {
    '#f8fafc': 'White paper',
    '#fef3c7': 'Warm cream paper',
    '#dcfce7': 'Mint paper',
    '#e0f2fe': 'Sky blue paper',
    '#fce7f3': 'Blush pink paper',
    '#1e293b': 'Slate dark paper',
  };

  const widthMm = Math.round(paper.width * 1000);
  const heightMm = Math.round(paper.height * 1000);

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'presets', label: 'Presets', icon: <Bookmark size={13} aria-hidden="true" /> },
    { id: 'sliders', label: 'Folds', icon: <Sliders size={13} aria-hidden="true" /> },
    { id: 'paper', label: 'Paper', icon: <FileText size={13} aria-hidden="true" /> },
    { id: 'steps', label: 'Steps', icon: <Layers size={13} aria-hidden="true" /> },
    { id: 'specs', label: 'Specs', icon: <Gauge size={13} aria-hidden="true" /> },
  ];

  return (
    <aside className="glass-panel editor-sidebar" aria-label="Fold Studio controls">
      <div className="sidebar-tabs-bar">
        <div className="sidebar-tabs" role="tablist" aria-label="Editor sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`sidebar-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close Fold Studio controls"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="sidebar-scroll-content">
        {/* TAB 1: PRESETS */}
        {activeTab === 'presets' && (
          <div className="panel-stack">
            <div className="preset-grid">
              {Object.values(ALL_PRESETS).map((p) => {
                const isSelected = p.id === presetId;
                return (
                  <button
                    type="button"
                    key={p.id}
                    className={`preset-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setPreset(p.id)}
                    aria-pressed={isSelected}
                  >
                    <div className="preset-name">{p.name}</div>
                    <div className="preset-meta">
                      {p.category.toUpperCase()} • {p.difficulty}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="panel-info-card">
              <div className="panel-info-title">{activePreset.name}</div>
              <p className="panel-info-body">{activePreset.description}</p>
              <div className="panel-info-accent">Span: {activePreset.wingspanDesc}</div>
            </div>
          </div>
        )}

        {/* TAB 2: PARAMETRIC FOLDS */}
        {activeTab === 'sliders' && (
          <div className="panel-stack">
            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-dihedral" title="Upward angle of wings relative to horizontal body">
                  Wing Dihedral Angle
                </label>
                <span className="control-value">{params.wingDihedral.toFixed(1)}°</span>
              </div>
              <input
                id="slider-dihedral"
                type="range"
                min="-10"
                max="35"
                step="0.5"
                value={params.wingDihedral}
                onChange={(e) => updateParams({ wingDihedral: parseFloat(e.target.value) })}
              />
              <div className="range-hints">
                <span>-10° Anhedral (Agile)</span>
                <span>+35° Dihedral (Self-leveling)</span>
              </div>
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-elevon" title="Trailing edge elevon deflection. Upward trim creates nose-up pitch moment">
                  Elevon Trim Deflection
                </label>
                <span className="control-value">{params.elevonDeflection.toFixed(1)}°</span>
              </div>
              <input
                id="slider-elevon"
                type="range"
                min="-20"
                max="20"
                step="0.5"
                value={params.elevonDeflection}
                onChange={(e) => updateParams({ elevonDeflection: parseFloat(e.target.value) })}
              />
              <div className="range-hints">
                <span>-20° (Dive Down)</span>
                <span>+20° (Pitch Up / Stall)</span>
              </div>
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-span" title="Position of main wing crease along the paper span">
                  Wing Fold Span Ratio
                </label>
                <span className="control-value">{Math.round(params.wingFoldPosition * 100)}%</span>
              </div>
              <input
                id="slider-span"
                type="range"
                min="0.2"
                max="0.8"
                step="0.02"
                value={params.wingFoldPosition}
                onChange={(e) => updateParams({ wingFoldPosition: parseFloat(e.target.value) })}
              />
              <div className="range-hints">
                <span>Narrow Dart Wings</span>
                <span>Broad Glider Span</span>
              </div>
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-nose" title="Length and layer density of folded nose ballast">
                  Nose Ballast Tuck
                </label>
                <span className="control-value">{Math.round(params.noseWeightTuck * 100)}%</span>
              </div>
              <input
                id="slider-nose"
                type="range"
                min="0.05"
                max="0.35"
                step="0.01"
                value={params.noseWeightTuck}
                onChange={(e) => updateParams({ noseWeightTuck: parseFloat(e.target.value) })}
              />
              <div className="range-hints">
                <span>Light Nose (Tail-Heavy)</span>
                <span>Heavy Forward CG</span>
              </div>
            </div>

            {onOpenCreaseEditor && (
              <button
                type="button"
                className="action-btn crease-inline-trigger"
                onClick={onOpenCreaseEditor}
              >
                <Scissors size={14} aria-hidden="true" />
                <span>
                  2D Crease Editor
                  {customFoldSteps.length > 0 ? ` (${customFoldSteps.length})` : ''}
                </span>
              </button>
            )}
          </div>
        )}

        {/* TAB 3: PAPER SPECIFICATIONS */}
        {activeTab === 'paper' && (
          <div className="panel-stack">
            <div className="control-group">
              <span className="control-section-label">Standard Paper Sheets</span>
              <div className="paper-preset-grid">
                {Object.entries(PAPER_PRESETS).map(([key, spec]) => (
                  <button
                    type="button"
                    key={key}
                    className={`action-btn paper-preset-btn ${paper.id === spec.id ? 'active' : ''}`}
                    onClick={() => selectPaperPreset(key)}
                  >
                    {spec.name.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-paper-width">Custom Width</label>
                <span className="control-value">{widthMm} mm</span>
              </div>
              <input
                id="slider-paper-width"
                type="range"
                min="100"
                max="350"
                step="1"
                value={widthMm}
                onChange={(e) => {
                  const nextW = parseInt(e.target.value, 10) / 1000;
                  setPaper({
                    ...paper,
                    id: 'custom',
                    name: 'Custom Sheet',
                    width: nextW,
                  });
                }}
              />
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-paper-length">Custom Length</label>
                <span className="control-value">{heightMm} mm</span>
              </div>
              <input
                id="slider-paper-length"
                type="range"
                min="100"
                max="420"
                step="1"
                value={heightMm}
                onChange={(e) => {
                  const nextH = parseInt(e.target.value, 10) / 1000;
                  setPaper({
                    ...paper,
                    id: 'custom',
                    name: 'Custom Sheet',
                    height: nextH,
                  });
                }}
              />
            </div>

            <div className="control-group">
              <div className="control-header">
                <label htmlFor="slider-paper-gsm">Paper Density (GSM)</label>
                <span className="control-value">{paper.gsm} g/m²</span>
              </div>
              <input
                id="slider-paper-gsm"
                type="range"
                min="50"
                max="220"
                step="5"
                value={paper.gsm}
                onChange={(e) => setPaper({ ...paper, gsm: parseInt(e.target.value, 10) })}
              />
              <div className="range-hints">
                <span>60 GSM (Airmail)</span>
                <span>80 GSM (Standard)</span>
                <span>160 GSM (Cardstock)</span>
              </div>
            </div>

            <div className="control-group">
              <div className="control-header">
                <span>Paper Surface Tint</span>
              </div>
              <div className="swatch-row">
                {Object.entries(swatchLabels).map(([hex, label]) => (
                  <button
                    type="button"
                    key={hex}
                    className={`paper-swatch ${paper.color === hex ? 'active' : ''}`}
                    aria-label={label}
                    aria-pressed={paper.color === hex}
                    onClick={() => setPaper({ ...paper, color: hex })}
                    style={{ background: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FOLD SEQUENCE STEPS */}
        {activeTab === 'steps' && (
          <div className="panel-stack">
            <div className="fold-scrubber">
              <div className="fold-step-controls">
                <span className="fold-step-title">
                  Fold Progress ({Math.round(foldProgress * 100)}%)
                </span>
                <span className="fold-step-counter">
                  Step {activeStepIndex + 1} of {steps.length}
                </span>
              </div>

              <div className="fold-step-slider-row">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Previous fold step"
                  disabled={activeStepIndex <= 0}
                  onClick={() => setActiveStepIndex(activeStepIndex - 1)}
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                </button>
                <input
                  aria-label="Fold progress"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={foldProgress}
                  onChange={(e) => setFoldProgress(parseFloat(e.target.value))}
                />
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Next fold step"
                  disabled={activeStepIndex >= steps.length - 1}
                  onClick={() => setActiveStepIndex(activeStepIndex + 1)}
                >
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="fold-quick-actions">
                <button
                  type="button"
                  className={`step-btn ${foldProgress === 0 ? 'active' : ''}`}
                  onClick={() => setFoldProgress(0)}
                >
                  Flat 0%
                </button>
                <button
                  type="button"
                  className={`step-btn ${foldProgress === 1 ? 'active' : ''}`}
                  onClick={() => setFoldProgress(1)}
                >
                  Folded 100%
                </button>
              </div>

              {currentStep && (
                <div className="fold-step-desc">
                  <strong>{currentStep.name}:</strong> {currentStep.description || 'Folding along crease'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: MASS & AERO SPECS */}
        {activeTab === 'specs' && (
          <div className="panel-stack">
            <div className="specs-card">
              <div className="specs-card-title">Aircraft Mass &amp; Aero Specs</div>
              <div className="specs-grid">
                <div className="hud-metric">
                  <div className="metric-label">Total Mass</div>
                  <div className="specs-value">{(massProps.mass * 1000).toFixed(2)} g</div>
                </div>
                <div className="hud-metric">
                  <div className="metric-label">Static Margin</div>
                  <div className="specs-value" style={{ color: marginColor }}>
                    {(massProps.staticMargin * 100).toFixed(2)} cm
                  </div>
                </div>
                <div className="hud-metric">
                  <div className="metric-label">Wingspan</div>
                  <div className="specs-value">{(massProps.wingspan * 100).toFixed(1)} cm</div>
                </div>
                <div className="hud-metric">
                  <div className="metric-label">Wing Area</div>
                  <div className="specs-value">{(massProps.totalWingArea * 10000).toFixed(0)} cm²</div>
                </div>
              </div>
              <div className="panel-info-body">
                Trim classification:{' '}
                <strong style={{ color: marginColor }}>{massProps.stabilityClass}</strong>{' '}
                (neutral point minus center of gravity along body axis).
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
