import React, { useRef, useState, useEffect } from 'react';
import { X, Trash2, Scissors } from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { FoldStep } from '../../core/folding/foldTypes';

interface CreaseEditor2DProps {
  isOpen: boolean;
  onClose: () => void;
}

type FlapChoice = 'auto' | FoldStep['movingSide'];

export const CreaseEditor2D: React.FC<CreaseEditor2DProps> = ({ isOpen, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pressedOutsideRef = useRef(false);

  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPoint, setCurrentPoint] = useState<{ x: number; y: number } | null>(null);
  const [isValley, setIsValley] = useState(true);
  const [foldAngle, setFoldAngle] = useState(60);
  const [movingSide, setMovingSide] = useState<FlapChoice>('auto');
  const [mirrorSymmetry, setMirrorSymmetry] = useState(true);

  const {
    paper,
    activePreset,
    customFoldSteps,
    addCustomFoldStep,
    removeCustomFoldStep,
    clearCustomCreases,
  } = useAirplaneStore();

  // Compute canvas pixel size matching paper aspect ratio
  const aspect = paper.height > 0 ? paper.width / paper.height : 0.77;
  const canvasH = 420;
  const canvasW = Math.max(220, Math.min(440, Math.round(canvasH * aspect)));
  const pad = 20;

  // Open/close native modal <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Draw crease pattern sheet
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const sheetW = W - pad * 2;
    const sheetH = H - pad * 2;

    ctx.clearRect(0, 0, W, H);

    // Paper sheet
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(pad, pad, sheetW, sheetH);
    ctx.strokeRect(pad, pad, sheetW, sheetH);

    // Center guide line
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#cbd5e1';
    ctx.moveTo(W / 2, pad);
    ctx.lineTo(W / 2, H - pad);
    ctx.stroke();
    ctx.setLineDash([]);

    // Preset crease lines
    ctx.lineWidth = 2;
    for (const step of activePreset.foldSteps) {
      const c = step.crease;
      ctx.beginPath();
      ctx.strokeStyle = step.isValley ? '#3b82f6' : '#ef4444';
      ctx.setLineDash(step.isValley ? [6, 4] : [8, 3, 2, 3]);
      ctx.moveTo(pad + c.x1 * sheetW, pad + c.y1 * sheetH);
      ctx.lineTo(pad + c.x2 * sheetW, pad + c.y2 * sheetH);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Custom fold steps
    for (const step of customFoldSteps) {
      const c = step.crease;
      ctx.beginPath();
      ctx.strokeStyle = step.isValley ? '#10b981' : '#f97316';
      ctx.lineWidth = 3;
      ctx.moveTo(pad + c.x1 * sheetW, pad + c.y1 * sheetH);
      ctx.lineTo(pad + c.x2 * sheetW, pad + c.y2 * sheetH);
      ctx.stroke();
    }

    // Active drag preview (+ mirrored preview when symmetry enabled)
    if (startPoint && currentPoint) {
      const drawPreview = (s: { x: number; y: number }, e: { x: number; y: number }) => {
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = isValley ? '#0ea5e9' : '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.moveTo(pad + s.x * sheetW, pad + s.y * sheetH);
        ctx.lineTo(pad + e.x * sheetW, pad + e.y * sheetH);
        ctx.stroke();
      };
      drawPreview(startPoint, currentPoint);
      if (mirrorSymmetry) {
        drawPreview(
          { x: 1 - startPoint.x, y: startPoint.y },
          { x: 1 - currentPoint.x, y: currentPoint.y }
        );
      }
      ctx.setLineDash([]);
    }
  }, [isOpen, paper, activePreset, customFoldSteps, startPoint, currentPoint, isValley, mirrorSymmetry, canvasW, canvasH]);

  const toNormalized = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const nx = Math.max(0, Math.min(1, (cx - pad) / (canvas.width - pad * 2)));
    const ny = Math.max(0, Math.min(1, (cy - pad) / (canvas.height - pad * 2)));
    return { x: nx, y: ny };
  };

  const resolveFlapSide = (x1: number, x2: number, y1: number, y2: number): FoldStep['movingSide'] => {
    if (movingSide !== 'auto') return movingSide;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    if (dy >= dx) {
      return (x1 + x2) * 0.5 < 0.5 ? 'left' : 'right';
    }
    return (y1 + y2) * 0.5 < 0.5 ? 'top' : 'bottom';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = toNormalized(e);
    if (!pt) return;
    setStartPoint(pt);
    setCurrentPoint(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!startPoint) return;
    const pt = toNormalized(e);
    if (pt) setCurrentPoint(pt);
  };

  const commitCrease = () => {
    if (startPoint && currentPoint) {
      const dist = Math.hypot(currentPoint.x - startPoint.x, currentPoint.y - startPoint.y);
      if (dist > 0.05) {
        const baseId = `custom-${Date.now()}`;
        const side = resolveFlapSide(startPoint.x, currentPoint.x, startPoint.y, currentPoint.y);
        addCustomFoldStep({
          id: baseId,
          name: `${isValley ? 'Valley' : 'Mountain'} ${foldAngle}° (${side})`,
          crease: {
            id: baseId,
            x1: startPoint.x,
            y1: startPoint.y,
            x2: currentPoint.x,
            y2: currentPoint.y,
          },
          angle: foldAngle,
          isValley,
          movingSide: side,
        });

        const avgX = (startPoint.x + currentPoint.x) * 0.5;
        if (mirrorSymmetry && Math.abs(avgX - 0.5) > 0.04) {
          const mirrorId = `${baseId}-m`;
          const mx1 = 1 - startPoint.x;
          const mx2 = 1 - currentPoint.x;
          const mirrorSide: FoldStep['movingSide'] =
            side === 'left' ? 'right' : side === 'right' ? 'left' : side;
          addCustomFoldStep({
            id: mirrorId,
            name: `${isValley ? 'Valley' : 'Mountain'} ${foldAngle}° (${mirrorSide})`,
            crease: {
              id: mirrorId,
              x1: mx1,
              y1: startPoint.y,
              x2: mx2,
              y2: currentPoint.y,
            },
            angle: foldAngle,
            isValley,
            movingSide: mirrorSide,
          });
        }
      }
    }
    setStartPoint(null);
    setCurrentPoint(null);
  };

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="crease-editor-title"
      className="glass-panel crease-dialog"
      onClose={() => {
        if (isOpen) onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        pressedOutsideRef.current = dialog ? isOutsideDialog(e, dialog) : false;
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (pressedOutsideRef.current && dialog && isOutsideDialog(e, dialog)) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Scissors size={18} color="#38bdf8" aria-hidden="true" />
          <h1 id="crease-editor-title" style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>
            2D Crease Pattern Editor
          </h1>
        </div>
        <button
          type="button"
          className="action-btn"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close 2D Crease Pattern Editor"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.45 }}>
        Drag across the sheet ({Math.round(paper.width * 1000)} × {Math.round(paper.height * 1000)} mm) to slice and fold the 3D airplane in real time. Green = custom valley, orange = custom mountain.
      </p>

      {/* Fold Options Row */}
      <div className="crease-options-grid">
        <div className="crease-option-item">
          <span className="crease-option-label">Direction</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className={`action-btn ${isValley ? 'active' : ''}`}
              onClick={() => setIsValley(true)}
            >
              Valley
            </button>
            <button
              type="button"
              className={`action-btn ${!isValley ? 'active' : ''}`}
              onClick={() => setIsValley(false)}
            >
              Mountain
            </button>
          </div>
        </div>

        <div className="crease-option-item">
          <div className="control-header">
            <label htmlFor="crease-angle-slider" className="crease-option-label">Angle</label>
            <span className="control-value">{foldAngle}°</span>
          </div>
          <input
            id="crease-angle-slider"
            type="range"
            min="0"
            max="180"
            step="5"
            value={foldAngle}
            onChange={(e) => setFoldAngle(parseInt(e.target.value, 10))}
          />
        </div>

        <div className="crease-option-item">
          <label htmlFor="crease-moving-side" className="crease-option-label">Moving Flap</label>
          <select
            id="crease-moving-side"
            className="crease-select"
            value={movingSide}
            onChange={(e) => setMovingSide(e.target.value as FlapChoice)}
          >
            <option value="auto">Auto Outer</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
            <option value="top">Top (Nose)</option>
            <option value="bottom">Bottom (Tail)</option>
          </select>
        </div>

        <label className="crease-checkbox-label">
          <input
            type="checkbox"
            checked={mirrorSymmetry}
            onChange={(e) => setMirrorSymmetry(e.target.checked)}
          />
          <span>Mirror L/R</span>
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className="crease-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitCrease}
          onPointerCancel={() => {
            setStartPoint(null);
            setCurrentPoint(null);
          }}
        />
      </div>

      {customFoldSteps.length > 0 && (
        <ul className="crease-step-list" aria-label="Custom fold steps">
          {customFoldSteps.map((step) => (
            <li key={step.id} className="crease-step-item">
              <span style={{ color: step.isValley ? '#34d399' : '#fb923c' }}>{step.name}</span>
              <button
                type="button"
                className="step-btn"
                onClick={() => removeCustomFoldStep(step.id)}
                aria-label={`Remove fold step ${step.name}`}
              >
                <Trash2 size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" className="action-btn" onClick={clearCustomCreases}>
          <Trash2 size={13} aria-hidden="true" />
          <span>Clear All</span>
        </button>
        <button type="button" className="mode-btn active" onClick={() => dialogRef.current?.close()}>
          Done &amp; Apply
        </button>
      </div>
    </dialog>
  );
};
