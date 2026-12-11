let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioContext) {
      const Candidate =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Candidate) return null;
      audioContext = new Candidate();
    }
    return audioContext;
  } catch (error) {
    console.warn('[pomodoro] Web Audio indisponível.', error);
    return null;
  }
}

/** Deve ser chamado a partir de um gesto do usuário (iniciar/pausar). */
export function primeAudio(): void {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === 'suspended') {
    void context.resume().catch(() => undefined);
  }
}

export type ChimeKind = 'focusComplete' | 'breakComplete';

/**
 * Chime curto e suave, sintetizado — nenhum arquivo de áudio necessário.
 */
export function playChime(kind: ChimeKind): void {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === 'suspended') {
    void context.resume().catch(() => undefined);
  }

  try {
    const startAt = context.currentTime + 0.04;
    const notes =
      kind === 'focusComplete'
        ? [523.25, 659.25, 783.99]
        : [659.25, 523.25, 440];

    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const noteStart = startAt + index * 0.15;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      envelope.gain.setValueAtTime(0.0001, noteStart);
      envelope.gain.exponentialRampToValueAtTime(0.09, noteStart + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, noteStart + 1.1);

      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 1.15);
    });
  } catch (error) {
    console.warn('[pomodoro] Não foi possível tocar o som.', error);
  }
}

export function playTestChime(): void {
  primeAudio();
  playChime('focusComplete');
}
