// Sonido corto para los avisos de la app. Se genera con WebAudio en vez de usar
// un archivo de audio: no suma un binario al repo, no depende de la red (la
// tablet del local suele tener internet pobre) y suena igual en Android y iOS.
//
// El silencio se guarda por dispositivo, no por usuario: el mismo encargado
// puede querer sonido en la tablet de hornos y no en su celular.

const MUTED_KEY = 'lcdmp_alerts_muted';

export const isAlertMuted = (): boolean => {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true';
  } catch {
    // Modo privado o almacenamiento bloqueado: por defecto suena.
    return false;
  }
};

export const setAlertMuted = (muted: boolean): void => {
  try {
    localStorage.setItem(MUTED_KEY, String(muted));
  } catch {
    // Sin almacenamiento el silencio no se recuerda, pero la app no se rompe.
  }
};

let context: AudioContext | null = null;

const getContext = (): AudioContext | null => {
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  return context;
};

// Volumen de cada nota, de 0 a 1. Se multiplica por el volumen del dispositivo,
// que es el que de verdad manda; arriba de 0.6 la onda satura y suena raspada.
export const ALERT_VOLUME = 0.5;

// Notas agudas y repetidas, para que se escuchen sobre la batidora.
export const BEEPS: { at: number; frequency: number }[] = [
  { at: 0, frequency: 880 },
  { at: 0.18, frequency: 1175 },
  { at: 0.36, frequency: 880 },
  { at: 0.54, frequency: 1175 },
];

export const playAlertSound = (): void => {
  if (isAlertMuted()) return;

  try {
    const ctx = getContext();
    if (!ctx) return;

    // El navegador suspende el contexto hasta que haya habido una interacción
    // del usuario; si el aviso llega antes, este resume lo deja listo para el
    // siguiente y este primer beep simplemente no se escucha.
    if (ctx.state === 'suspended') void ctx.resume();

    const start = ctx.currentTime;
    for (const { at, frequency } of BEEPS) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      // Rampas exponenciales en vez de un corte seco, que suena a click.
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.exponentialRampToValueAtTime(ALERT_VOLUME, start + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + 0.15);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start + at);
      oscillator.stop(start + at + 0.16);
    }
  } catch (error) {
    console.warn('No se pudo reproducir el sonido del aviso:', error);
  }
};
