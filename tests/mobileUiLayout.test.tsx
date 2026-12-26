import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { NavigationHeader } from '../src/components/ui/NavigationHeader';
import { TelemetryHUD } from '../src/components/ui/TelemetryHUD';
import { LaunchControls } from '../src/components/ui/LaunchControls';

const MAIN_CSS_PATH = resolve(import.meta.dirname, '../src/styles/main.css');

describe('Mobile & Viewport-First UI Layout', () => {
  it('renders NavigationHeader with compact single-row controls and collapsed Overlays popover by default', () => {
    const html = renderToStaticMarkup(<NavigationHeader />);
    expect(html).toContain('nav-header');
    expect(html).toContain('aria-controls="overlays-popover"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('id="overlays-popover"');
    expect(html).not.toContain('Center of Mass (CG)');
    expect(html).not.toContain('Reset to Launch Pad');
  });

  it('renders App in studio mode with the Studio bottom dock pill and without the Flight dock', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('studio-dock-pill');
    expect(html).toContain('Creases');
    expect(html).toContain('Test Fly');
    expect(html).not.toContain('flight-dock-pill');
    expect(html).not.toContain('id="launch-aim-sheet"');
    expect(html).not.toContain('crease-floating-trigger');
  });

  it('renders TelemetryHUD as a slim collapsed pill without the detail card by default', () => {
    const html = renderToStaticMarkup(<TelemetryHUD />);
    expect(html).toContain('telemetry-pill');
    expect(html).toContain('aria-controls="telemetry-detail-card"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('id="telemetry-detail-card"');
    expect(html).not.toContain('Camera View');
  });

  it('renders LaunchControls with aim sheet closed when aimOpen is false', () => {
    const html = renderToStaticMarkup(
      <LaunchControls aimOpen={false} onAimOpenChange={() => {}} />
    );
    expect(html).toContain('flight-dock-pill');
    expect(html).toContain('aria-controls="launch-aim-sheet"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('id="launch-aim-sheet"');
    expect(html).not.toContain('id="camera-picker-popover"');
  });

  it('enforces single-row bars and non-overlapping mobile sheets above the bottom dock pill in main.css', () => {
    const css = readFileSync(MAIN_CSS_PATH, 'utf8');
    expect(css).toMatch(/\.nav-header\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(css).toMatch(/\.bottom-dock-pill\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(css).toMatch(/\.editor-sidebar\s*\{[^}]*bottom:\s*calc\(70px \+ env\(safe-area-inset-bottom, 0px\)\)/);
    expect(css).toMatch(/\.aim-sheet\s*\{[^}]*bottom:\s*calc\(70px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  });
});
