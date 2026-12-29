// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

function validate(en: object, zh: object, ...args: string[]) {
  const cwd = mkdtempSync(join(tmpdir(), 'i18n-validate-'));
  try {
    const locales = join(cwd, 'src', 'locales');
    mkdirSync(locales, { recursive: true });
    writeFileSync(join(locales, 'en.json'), JSON.stringify(en));
    writeFileSync(join(locales, 'zh.json'), JSON.stringify(zh));
    writeFileSync(join(cwd, 'src', 'Page.tsx'), [
      "const html = '<div>Not rendered</div>';",
      'const Page = () => <p>Sample text</p>;',
      'const More = () => <p>第二行{t("nav.home")}</p>;',
    ].join('\n'));
    const script = resolve('scripts/i18n-validate.js');
    const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
    if (result.error) throw result.error;
    expect(result.stderr).toBe('');
    return result;
  } finally {
    rmSync(cwd, { recursive: true });
  }
}

const en = { nav: { home: 'Home' } };
const zh = { nav: { home: '首页' } };

it('keeps heuristic text findings informational in strict mode', () => {
  const result = validate(en, zh, '--strict');
  expect(result.stdout).toContain('Sample text');
  expect(result.stdout).toContain('第二行');
  expect(result.stdout).not.toContain('Not rendered');
  expect(result.status).toBe(0);
});

it.each([
  [{ nav: {} }, zh, '英文'],
  [en, { nav: {} }, '中文'],
] as const)('fails strict checks when either locale lacks a nested key', (english, chinese, missing) => {
  const result = validate(english, chinese, '--strict');
  expect(result.stdout).toContain(missing + '缺失键');
  expect(result.stdout).toContain('nav.home');
  expect(result.status).toBe(1);
});

it('preserves the default report-only exit status', () => {
  const result = validate(en, {});
  expect(result.stdout).toContain('nav.home');
  expect(result.status).toBe(0);
});
