import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isAlertMuted, setAlertMuted, playAlertSound } from '../alertSound';

// El módulo cachea el AudioContext entre llamadas (crear uno por beep agota el
// límite del navegador), así que cada test de sonido carga el módulo de nuevo.
const freshPlay = async () => {
  vi.resetModules();
  return (await import('../alertSound')).playAlertSound;
};

// jsdom no trae WebAudio: se simula lo mínimo que usa el util.
const makeNode = () => ({
  type: '',
  frequency: { value: 0 },
  gain: {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  },
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
});

const makeContext = (state = 'running') => {
  const resume = vi.fn();
  const oscillators: ReturnType<typeof makeNode>[] = [];
  return {
    resume,
    oscillators,
    state,
    currentTime: 0,
    destination: {},
    createOscillator: vi.fn(() => {
      const node = makeNode();
      oscillators.push(node);
      return node;
    }),
    createGain: vi.fn(makeNode),
  };
};

describe('alertSound', () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as any).AudioContext;
    delete (window as any).webkitAudioContext;
  });

  afterEach(() => vi.restoreAllMocks());

  it('suena por defecto, sin nada guardado', () => {
    expect(isAlertMuted()).toBe(false);
  });

  it('recuerda el silencio por dispositivo', () => {
    setAlertMuted(true);
    expect(isAlertMuted()).toBe(true);

    setAlertMuted(false);
    expect(isAlertMuted()).toBe(false);
  });

  it('suena por defecto cuando el almacenamiento está bloqueado', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(isAlertMuted()).toBe(false);
  });

  it('no revienta si no se puede guardar el silencio', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => setAlertMuted(true)).not.toThrow();
  });

  it('emite dos notas cortas', async () => {
    const ctx = makeContext();
    (window as any).AudioContext = vi.fn(() => ctx);

    await (await freshPlay())();

    expect(ctx.createOscillator).toHaveBeenCalledTimes(2);
    expect(ctx.oscillators.map(o => o.frequency.value)).toEqual([880, 1175]);
    expect(ctx.oscillators.every(o => o.start.mock.calls.length === 1 && o.stop.mock.calls.length === 1)).toBe(true);
  });

  it('no emite nada cuando está silenciado', async () => {
    const ctx = makeContext();
    (window as any).AudioContext = vi.fn(() => ctx);
    setAlertMuted(true);

    await (await freshPlay())();

    expect(ctx.createOscillator).not.toHaveBeenCalled();
  });

  it('despierta el contexto que el navegador dejó suspendido', async () => {
    const ctx = makeContext('suspended');
    (window as any).AudioContext = vi.fn(() => ctx);

    await (await freshPlay())();

    expect(ctx.resume).toHaveBeenCalled();
  });

  it('no hace nada en un navegador sin WebAudio', async () => {
    const play = await freshPlay();
    expect(() => play()).not.toThrow();
  });

  it('no propaga un error de WebAudio', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    (window as any).AudioContext = vi.fn(() => {
      throw new Error('boom');
    });

    const play = await freshPlay();
    expect(() => play()).not.toThrow();
    expect(console.warn).toHaveBeenCalled();
  });
});
