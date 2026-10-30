import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

describe('TV startup scenery', () => {
  it('uses the adventure image before JavaScript starts', () => {
    const html = source('../../index.html');
    expect(html).toContain('rel="preload" as="image" href="./brand/tv-adventure-background.jpg"');
    expect(html).toContain("url('./brand/tv-adventure-background.jpg')");
  });

  it('uses the same scenery while encrypted credentials initialize', () => {
    const gate = source('../components/tv-credential-gate.tsx');
    expect(gate).toContain('className="tv dark is-adventure"');
    expect(gate).toContain('src="./brand/tv-adventure-background.jpg"');
  });

  it('keeps adventure scenery during session loading without the old login image', () => {
    const app = source('../App.tsx');
    // Other adventure destinations may change without affecting startup.
    expect(app).toContain('const isAdventure = session.isLoading ||');
    expect(app).not.toContain('tv-login-background.jpg');
  });
});
