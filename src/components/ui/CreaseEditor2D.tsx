import React, { useRef, useState, useEffect } from 'react';
import { X, Plus, Trash2, Scissors } from 'lucide-react';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { CreaseLine } from '../../core/folding/foldTypes';

interface CreaseEditor2DProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreaseEditor2D: React.FC<CreaseEditor2DProps> = ({ isOpen, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentMouse, setCurrentMouse] = useState<{ x: number; y: number } | null>(null);

  const {
    paper,
    activePreset,
    customCreases,
    addCustomCrease,
    clearCustomCreases,
  } = useAirplaneStore();

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Draw Paper Sheet
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(20, 20, W - 40, H - 40);
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Center guide line
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#cbd5e1';
    ctx.moveTo(W / 2, 20);
    ctx.lineTo(W / 2, H - 20);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Preset Crease Lines
    const steps = activePreset.foldSteps;
    ctx.lineWidth = 2;
    for (const step of steps) {
      const c = step.crease;
      const x1 = 20 + c.x1 * (W - 40);
      const y1 = 20 + c.y1 * (H - 40);
      const x2 = 20 + c.x2 * (W - 40);
      const y2 = 20 + c.y2 * (H - 40);

      ctx.beginPath();
      ctx.strokeStyle = step.isValley ? '#3b82f6' : '#ef4444'; // Blue valley, red mountain
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Draw Custom User Creases
    for (const c of customCreases) {
      const x1 = 20 + c.x1 * (W - 40);
      const y1 = 20 + c.y1 * (H - 40);
      const x2 = 20 + c.x2 * (W - 40);
      const y2 = 20 + c.y2 * (H - 40);

      ctx.beginPath();
      ctx.strokeStyle = '#10b981'; // Green for custom
      ctx.lineWidth = 3;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Draw In-progress line
    if (startPoint && currentMouse) {
      const x1 = 20 + startPoint.x * (W - 40);
      const y1 = 20 + startPoint.y * (H - 40);
      const x2 = 20 + currentMouse.x * (W - 40);
      const y2 = 20 + currentMouse.y * (H - 40);

      ctx.beginPath();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#f59e0b'; // Amber drafting line
      ctx.lineWidth = 2.5;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [isOpen, paper, activePreset, customCreases, startPoint, currentMouse]);

  if (!isOpen) return null;

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left - 20;
    const py = e.clientY - rect.top - 20;
    const nx = Math.max(0, Math.min(1, px / (canvas.width - 40)));
    const ny = Math.max(0, Math.min(1, py / (canvas.height - 40)));

    setStartPoint({ x: nx, y: ny });
    setCurrentMouse({ x: nx, y: ny });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!startPoint) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left - 20;
    const py = e.clientY - rect.top - 20;
    const nx = Math.max(0, Math.min(1, px / (canvas.width - 40)));
    const ny = Math.max(0, Math.min(1, py / (canvas.height - 40)));

    setCurrentMouse({ x: nx, y: ny });
  };

  const handleMouseUp = () => {
    if (startPoint && currentMouse) {
      const dist = Math.hypot(currentMouse.x - startPoint.x, currentMouse.y - startPoint.y);
      if (dist > 0.05) {
        addCustomCrease({
          id: `custom-${Date.now()}`,
          x1: startPoint.x,
          y1: startPoint.y,
          x2: currentMouse.x,
          y2: currentMouse.y,
        });
      }
    }
    setStartPoint(null);
    setCurrentMouse(null);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '520px',
          maxWidth: '90vw',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Scissors size={18} color="#38bdf8" />
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>2D Crease Pattern Editor</h3>
          </div>
          <button className="action-btn" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Click and drag across the unfolded paper sheet to define custom fold lines. Blue lines are valley folds, red lines are mountain folds, and green lines are custom creases.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <canvas
            ref={canvasRef}
            width={400}
            height={520}
            style={{
              background: '#090d16',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              cursor: 'crosshair',
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="action-btn" onClick={clearCustomCreases}>
            <Trash2 size={13} />
            <span>Clear Custom Creases</span>
          </button>
          <button className="mode-btn active" onClick={onClose}>
            Done & Apply
          </button>
        </div>
      </div>
    </div>
  );
};
