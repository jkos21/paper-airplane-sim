import React, { useState } from 'react';
import {
  Sliders,
  FileText,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Scissors,
} from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { ALL_PRESETS } from '../../core/folding/presets';
import { PAPER_PRESETS } from '../../core/paper/paperTypes';
import { STABILITY_MARGIN_THRESHOLD } from '../../core/paper/massCalculator';

interface EditorPanelProps {
  onOpenCreaseEditor?: () => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({ onOpenCreaseEditor }) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'sliders' | 'paper'>('sliders');
  const [collapsed, setCollapsed] = useState(false);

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

  return (
    <aside className={`glass-panel editor-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Mobile-friendly collapse bar */}
      <div className="sidebar-collapse-bar">
        <span className="sidebar-collapse-title">Fold Studio Controls</span>
        <button
          type="button"
          className="action-btn sidebar-collapse-btn"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand Fold Studio controls' : 'Collapse Fold Studio controls'}
        >
          {collapsed ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
          <span>{collapsed ? 'Show' : 'Hide'}</span>
        </button>
      </div>

      {/* Sidebar Navigation Tabs */}
      {!collapsed && (
        <>
          <div className="sidebar-tabs" role="tablist" aria-label="Editor sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'presets'}
              className={`sidebar-tab-btn ${activeTab === 'presets' ? 'active' : ''}`}
              onClick={() => setActiveTab('presets')}
            >
              <Bookmark size={13} aria-hidden="true" />
              <span>Presets</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sliders'}
              className={`sidebar-tab-btn ${activeTab === 'sliders' ? 'active' : ''}`}
              onClick={() => setActiveTab('sliders')}
            >
              <Sliders size={13} aria-hidden="true" />
              <span>Parametric</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'paper'}
              className={`sidebar-tab-btn ${activeTab === 'paper' ? 'active' : ''}`}
              onClick={() => setActiveTab('paper')}
            >
              <FileText size={13} aria-hidden="true" />
              <span>Paper</span>
            </button>
          </div>

          <div className="sidebar-scroll-content">
            {/* TAB 1: PRESETS */}
            {activeTab === 'presets' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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

                {/* Active Preset Detail Info Box */}
                <div
                  style={{
                    background: 'rgba(0,0,0,0.25)',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontSize: '12px',
                    lineHeight: '1.5',
                    color: 'var(--text-muted)',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#fff', marginBottom: '4px' }}>
                    {activePreset.name}
                  </div>
                  <p>{activePreset.description}</p>
                  <div style={{ marginTop: '8px', color: 'var(--accent-cyan)', fontSize: '11px' }}>
                    Span: {activePreset.wingspanDesc}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PARAMETRIC SLIDERS */}
            {activeTab === 'sliders' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Wing Dihedral Slider */}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-dim)' }}>
                    <span>-10° Anhedral (Agile)</span>
                    <span>+35° Dihedral (Self-leveling)</span>
                  </div>
                </div>

                {/* Elevon Trim Tab Slider */}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-dim)' }}>
                    <span>-20° (Dive Down)</span>
                    <span>+20° (Pitch Up / Stall)</span>
                  </div>
                </div>

                {/* Wing Fold Span Ratio */}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-dim)' }}>
                    <span>Narrow Dart Wings</span>
                    <span>Broad Glider Span</span>
                  </div>
                </div>

                {/* Nose Lock Weight Tuck */}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-dim)' }}>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Paper Preset Buttons */}
                <div className="control-group">
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Standard Paper Sheets
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                    {Object.entries(PAPER_PRESETS).map(([key, spec]) => (
                      <button
                        type="button"
                        key={key}
                        className={`action-btn ${paper.id === spec.id ? 'active' : ''}`}
                        onClick={() => selectPaperPreset(key)}
                        style={{ fontSize: '11px', textAlign: 'left', padding: '6px 8px' }}
                      >
                        {spec.name.split(' (')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Sheet Dimensions */}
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

                {/* Paper Density GSM Slider */}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-dim)' }}>
                    <span>60 GSM (Airmail)</span>
                    <span>80 GSM (Standard)</span>
                    <span>160 GSM (Cardstock)</span>
                  </div>
                </div>

                {/* Color Swatch */}
                <div className="control-group">
                  <div className="control-header">
                    <span>Paper Surface Tint</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {Object.entries(swatchLabels).map(([hex, label]) => (
                      <button
                        type="button"
                        key={hex}
                        aria-label={label}
                        aria-pressed={paper.color === hex}
                        onClick={() => setPaper({ ...paper, color: hex })}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: hex,
                          border: paper.color === hex ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.2)',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FOLD SEQUENCE STEP INSPECTOR */}
            <div className="fold-scrubber">
              <div className="fold-step-controls">
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#fff' }}>
                  Fold Sequence ({Math.round(foldProgress * 100)}%)
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Step {activeStepIndex + 1} of {steps.length}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Previous fold step"
                  disabled={activeStepIndex <= 0}
                  onClick={() => setActiveStepIndex(activeStepIndex - 1)}
                >
                  <ChevronLeft size={13} aria-hidden="true" />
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
                  <ChevronRight size={13} aria-hidden="true" />
                </button>
              </div>

              {currentStep && (
                <div style={{ fontSize: '11px', color: 'var(--accent-cyan)', marginTop: '2px' }}>
                  <strong>{currentStep.name}:</strong> {currentStep.description || 'Folding along crease'}
                </div>
              )}
            </div>

            {/* MASS & AERODYNAMIC TELEMETRY CARD */}
            <div
              style={{
                background: 'rgba(0,0,0,0.3)',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Aircraft Mass &amp; Aero Specs
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>TOTAL MASS</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                    {(massProps.mass * 1000).toFixed(2)} g
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>STATIC MARGIN</div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: marginColor,
                    }}
                  >
                    {(massProps.staticMargin * 100).toFixed(2)} cm
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>WINGSPAN</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                    {(massProps.wingspan * 100).toFixed(1)} cm
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>WING AREA</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                    {(massProps.totalWingArea * 10000).toFixed(0)} cm²
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </aside>
  );
};
