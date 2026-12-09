import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { writeFileAtomic, readJsonSafe } from './atomic-json.js';

describe('atomic-json', () => {
  let dir;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'atomic-json-'));
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  describe('writeFileAtomic', () => {
    it('writes the file contents', async () => {
      const file = path.join(dir, 'out.json');
      await writeFileAtomic(file, '{"a":1}');
      expect(await fs.readFile(file, 'utf-8')).toBe('{"a":1}');
    });

    it('truncates a longer previous file (no stale tail)', async () => {
      const file = path.join(dir, 'out.json');
      await writeFileAtomic(file, JSON.stringify({ long: 'x'.repeat(200) }));
      await writeFileAtomic(file, '{"short":1}');
      const data = await fs.readFile(file, 'utf-8');
      expect(data).toBe('{"short":1}');
      expect(() => JSON.parse(data)).not.toThrow();
    });

    it('applies the mode option', async () => {
      const file = path.join(dir, 'secret.json');
      await writeFileAtomic(file, '{}', { mode: 0o600 });
      const stat = await fs.stat(file);
      expect(stat.mode & 0o777).toBe(0o600);
    });

    it('leaves no temp files behind', async () => {
      const file = path.join(dir, 'out.json');
      await writeFileAtomic(file, '{}');
      const entries = await fs.readdir(dir);
      expect(entries).toEqual(['out.json']);
    });
  });

  describe('readJsonSafe', () => {
    it('parses valid JSON', async () => {
      const file = path.join(dir, 'in.json');
      await fs.writeFile(file, '{"a":1}');
      expect(await readJsonSafe(file, null)).toEqual({ a: 1 });
    });

    it('returns the fallback when the file is missing', async () => {
      const file = path.join(dir, 'missing.json');
      expect(await readJsonSafe(file, { collections: {} })).toEqual({ collections: {} });
    });

    it('returns the fallback and quarantines a corrupt file', async () => {
      const file = path.join(dir, 'bad.json');
      await fs.writeFile(file, '{"a":1}GARBAGE');
      const result = await readJsonSafe(file, { collections: {} });
      expect(result).toEqual({ collections: {} });
      await expect(fs.access(file)).rejects.toThrow();
      expect(await fs.readFile(`${file}.corrupt`, 'utf-8')).toBe('{"a":1}GARBAGE');
    });
  });
});
