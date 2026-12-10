import { describe, expect, it } from 'vitest';
import { calcularHashLaudo, gerarNumeroLaudo, hashCurto } from './laudo';

describe('laudo', () => {
  it('numera por tipo e ano', () => {
    expect(gerarNumeroLaudo('entrada', 2026, [])).toBe('VE-2026-0001');
    expect(gerarNumeroLaudo('entrada', 2026, ['VE-2026-0001', 'VE-2026-0007', 'VS-2026-0009', 'VE-2025-0099'])).toBe('VE-2026-0008');
    expect(gerarNumeroLaudo('saida', 2027, ['VS-2026-0009'])).toBe('VS-2027-0001');
  });
  it('hash não depende da ordem das chaves, mas muda com o conteúdo', async () => {
    const a = await calcularHashLaudo({ x: 1, y: 'b' });
    const b = await calcularHashLaudo({ y: 'b', x: 1 });
    const c = await calcularHashLaudo({ x: 2, y: 'b' });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(hashCurto(a)).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  });
});

import { sha256Puro } from './sha256';
describe('sha256 em JavaScript (para HTTP na rede local)', () => {
  it('dá o mesmo resultado do nativo', async () => {
    const texto = 'Vistoria de imóveis ' + 'x'.repeat(200);
    const nativo = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))).toString('hex');
    expect(sha256Puro(new TextEncoder().encode(texto))).toBe(nativo);
    expect(sha256Puro(new Uint8Array())).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
});
