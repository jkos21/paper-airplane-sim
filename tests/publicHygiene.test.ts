import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = resolve(import.meta.dirname, '..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Public-Readiness License, CSP & Repository Hygiene', () => {
  it('includes a valid MIT LICENSE file', () => {
    const licensePath = resolve(ROOT_DIR, 'LICENSE');
    expect(existsSync(licensePath)).toBe(true);
    const text = readRepoFile('LICENSE');
    expect(text).toContain('MIT License');
    expect(text).toContain('Copyright (c) 2026 James Kosterman');
    expect(text).toContain('WITHOUT WARRANTY OF ANY KIND');
  });

  it('ships required documentation, CI, deploy, and Dependabot files', () => {
    const requiredFiles = [
      'README.md',
      'ROADMAP.md',
      'AGENTS.md',
      'solution_architecture.md',
      'index.html',
      '.github/workflows/ci.yml',
      '.github/workflows/deploy.yml',
      '.github/dependabot.yml',
    ];
    for (const relPath of requiredFiles) {
      expect(existsSync(resolve(ROOT_DIR, relPath)), `${relPath} must exist`).toBe(true);
    }
  });

  it('keeps index.html free of external HTTP(S) URLs for Zero-API CSP compliance', () => {
    const html = readRepoFile('index.html');
    expect(/https?:\/\//i.test(html)).toBe(false);
  });

  it('contains zero local paths, private infra identifiers, personal emails, or parent-repo links', () => {
    const filesToScan = [
      'README.md',
      'ROADMAP.md',
      'AGENTS.md',
      'solution_architecture.md',
      'index.html',
      'LICENSE',
      'vite.config.ts',
      '.github/workflows/ci.yml',
      '.github/workflows/deploy.yml',
      '.github/dependabot.yml',
    ];

    // Generic structural patterns so this public test never stores real identifiers
    const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'local home path', regex: /\/(?:Users|home)\/[a-z0-9._-]+\//i },
      { label: 'AWS ARN prefix', regex: /\barn:aws:[a-z0-9-]*:/i },
      { label: 'S3 URI scheme', regex: /\bs3:\/\//i },
      { label: 'CloudFront domain', regex: /\.cloudfront\.net\b/i },
      { label: 'CloudFront distribution id', regex: /\bE[A-Z0-9]{12,13}\b/ },
      { label: 'Route 53 hosted zone id', regex: /\bZ[A-Z0-9]{13}\b/ },
      { label: 'personal gmail address', regex: /[a-z0-9._%+-]+@gmail\.com\b/i },
      { label: 'private infra phrasing', regex: /\bmanaged\s+privately\b/i },
      { label: 'parent-directory markdown link', regex: /\]\(\.\.\//i },
    ];

    for (const relPath of filesToScan) {
      const content = readRepoFile(relPath);
      for (const { label, regex } of forbiddenPatterns) {
        // deploy.yml intentionally references the secret-backed bucket URI template
        if (relPath === '.github/workflows/deploy.yml' && label === 'S3 URI scheme') {
          const matches = content.match(/\bs3:\/\/[^\s"'/]+/gi) || [];
          for (const m of matches) {
            expect(m, 'deploy.yml S3 URI must come exclusively from secret').toBe('s3://${AWS_S3_BUCKET}');
          }
          continue;
        }
        expect(regex.test(content), `${relPath} must not contain ${label}`).toBe(false);
      }
    }
  });

  it('defines required CI test-and-syntax job and provider-neutral deploy workflow names', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    expect(ci).toContain('test-and-syntax:');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm run verify');
    expect(ci).toContain('gitleaks');

    const deploy = readRepoFile('.github/workflows/deploy.yml');
    expect(deploy).toContain('name: Deploy');
    expect(deploy).toContain('name: Verify & deploy');
    expect(deploy).toContain('name: Upload static assets');
    expect(deploy).toContain('name: Invalidate CDN cache');
  });
});
