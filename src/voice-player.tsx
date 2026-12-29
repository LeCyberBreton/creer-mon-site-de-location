import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { duration, type Voice } from './voice';

// Never starts by itself.
export function VoicePlayer({ voice }: { voice: Voice }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const address = URL.createObjectURL(new Blob([voice.bytes], { type: voice.type }));
    if (audio.current) audio.current.src = address;
    return () => URL.revokeObjectURL(address);
  }, [voice]);

  function toggle() {
    const sound = audio.current;
    if (!sound) return;
    if (!sound.paused) return sound.pause();
    setFailed(false);
    sound.play().catch((error: unknown) => {
      // Pausing at once is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
    });
  }

  return (
    <>
      <audio
        ref={audio}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button type="button" class={playing ? 'quiet listen playing' : 'quiet listen'} onClick={toggle}>
        {playing ? 'Mettre en pause' : `Écouter (${duration(voice.seconds)})`}
      </button>
      {failed && (
        <p class="problem" role="alert">
          Ce message ne peut pas être écouté sur cet appareil.
        </p>
      )}
    </>
  );
}
