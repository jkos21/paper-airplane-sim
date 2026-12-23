import React, { useState } from 'react';
import {
  Sliders,
  FileText,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Info,
  Scale,
  Maximize2,
  Wind,
} from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { ALL_PRESETS } from '../../core/folding/presets';
import { PAPER_PRESETS } from '../../core/paper/paperTypes';

export const EditorPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'presets' | 'sliders' | 'paper'>('sliders');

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
  } = useAirplaneStore();

  const steps = activePreset.foldSteps;
  const currentStep = steps[activeStepIndex] || steps[0];

  return (
    <aside className="glass-panel editor-sidebar">
      {/* Sidebar Navigation Tabs */}
      <div className="sidebar-tabs">
        <button
          className={`sidebar-tab-btn ${activeTab === 'presets' ? 'active' : ''}`}
          onClick={() => setActiveTab('presets')}
        >
          <Bookmark size={13} />
          <span>Presets</span>
        </button>
        <button
          className={`sidebar-tab-btn ${activeTab === 'sliders' ? 'active' : ''}`}
          onClick={() => setActiveTab('sliders')}
        >
          <Sliders size={13} />
          <span>Parametric</span>
        </button>
        <button
          className={`sidebar-tab-btn ${activeTab === 'paper' ? 'active' : ''}`}
          onClick={() => setActiveTab('paper')}
        >
          <FileText size={13} />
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
                  <div
                    key={p.id}
                    className={`preset-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setPreset(p.id)}
                  >
                    <div className="preset-name">{p.name}</div>
                    <div className="preset-meta">
                      {p.category.toUpperCase()} • {p.difficulty}
                    </div>
                  </div>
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
                <span title="Upward angle of wings relative to horizontal body">Wing Dihedral Angle</span>
                <span className="control-value">{params.wingDihedral.toFixed(1)}°</span>
              </div>
              <input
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
                <span title="Trailing edge elevon deflection. Upward trim creates nose-up pitch moment">
                  Elevon Trim Deflection
                </span>
                <span className="control-value">{params.elevonDeflection.toFixed(1)}°</span>
              </div>
              <input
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
                <span title="Position of main wing crease along the paper span">Wing Fold Span Ratio</span>
                <span className="control-value">{Math.round(params.wingFoldPosition * 100)}%</span>
              </div>
              <input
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
                <span title="Length and layer density of folded nose ballast">Nose Ballast Tuck</span>
                <span className="control-value">{Math.round(params.noseWeightTuck * 100)}%</span>
              </div>
              <input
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
          </div>
        )}

        {/* TAB 3: PAPER SPECIFICATIONS */}
        {activeTab === 'paper' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Paper Preset Buttons */}
            <div className="control-group">
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                Standard Paper Sheets
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {Object.entries(PAPER_PRESETS).map(([key, spec]) => (
                  <button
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

            {/* Paper Density GSM Slider */}
            <div className="control-group">
              <div className="control-header">
                <span>Paper Density (GSM)</span>
                <span className="control-value">{paper.gsm} g/m²</span>
              </div>
              <input
                type="range"
                min="50"
                max="220"
                step="5"
                value={paper.gsm}
                onChange={(e) => setPaper({ ...paper, gsm: parseInt(e.target.value) })}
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
              <div style={{ display: 'flex', gap: '8px' }}>
                {['#f8fafc', '#fef3c7', '#dcfce7', '#e0f2fe', '#fce7f3', '#1e293b'].map((hex) => (
                  <button
                    key={hex}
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
              Fold Sequence
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Step {activeStepIndex + 1} of {steps.length}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <button
              className="step-btn"
              disabled={activeStepIndex <= 0}
              onClick={() => setActiveStepIndex(activeStepIndex - 1)}
            >
              <ChevronLeft size={13} />
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={foldProgress}
              onChange={(e) => setFoldProgress(parseFloat(e.target.value))}
            />
            <button
              className="step-btn"
              disabled={activeStepIndex >= steps.length - 1}
              onClick={() => setActiveStepIndex(activeStepIndex + 1)}
            >
              <ChevronRight size={13} />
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
            Aircraft Mass & Aero Specs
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
                  color: massProps.staticMargin > 0.002 ? '#34d399' : '#f87171',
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
    </aside>
  );
};
