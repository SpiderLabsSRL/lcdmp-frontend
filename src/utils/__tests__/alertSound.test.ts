import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isAlertMuted, setAlertMuted, playAlertSound, BEEPS, ALERT_VOLUME } from '../alertSound';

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
  const gains: ReturnType<typeof makeNode>[] = [];
  return {
    resume,
    oscillators,
    gains,
    state,
    currentTime: 0,
    destination: {},
    createOscillator: vi.fn(() => {
      const node = makeNode();
      oscillators.push(node);
      return node;
    }),
    createGain: vi.fn(() => {
      const node = makeNode();
      gains.push(node);
      return node;
    }),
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

  // Contra BEEPS y ALERT_VOLUME, no contra valores fijos: así cambiar el patrón
  // o el volumen del aviso no rompe el test.
  it('emite una nota corta por cada beep definido', async () => {
    const ctx = makeContext();
    (window as any).AudioContext = vi.fn(() => ctx);

    await (await freshPlay())();

    expect(ctx.createOscillator).toHaveBeenCalledTimes(BEEPS.length);
    expect(ctx.oscillators.map(o => o.frequency.value)).toEqual(BEEPS.map(b => b.frequency));
    expect(ctx.oscillators.every(o => o.start.mock.calls.length === 1 && o.stop.mock.calls.length === 1)).toBe(true);
  });

  it('cada nota sube hasta el volumen configurado y vuelve al silencio', async () => {
    const ctx = makeContext();
    (window as any).AudioContext = vi.fn(() => ctx);

    await (await freshPlay())();

    expect(ctx.gains).toHaveLength(BEEPS.length);
    for (const [index, gain] of ctx.gains.entries()) {
      const peaks = gain.gain.exponentialRampToValueAtTime.mock.calls.map(([value]: [number]) => value);
      // Sube al volumen y después se apaga: el silencio no es 0 porque una
      // rampa exponencial no admite cero.
      expect(peaks[0]).toBe(ALERT_VOLUME);
      expect(peaks[1]).toBeLessThan(ALERT_VOLUME);
      // La nota arranca en el momento que dice su beep
      expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(expect.any(Number), BEEPS[index].at);
    }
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
