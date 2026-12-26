import { useEffect, useRef } from 'react';

// Boss-supplied animated character loops (real motion video, faces unchanged).
// Original portraits remain as poster/fallback.
export const CHARACTERS = {
  aria: {
    id: 'aria', name: 'Aria', img: 'assets/aria.webp', video: 'assets/aria-motion.mp4',
    tagline: 'Warm • Creative • Expressive',
    personality: 'Warm, creative and expressive. Aria loves ideas, stories and encouraging you.',
    voice: 'Soft feminine voice',
  },
  kai: {
    id: 'kai', name: 'Kai', img: 'assets/kai.webp', video: 'assets/kai-motion.mp4',
    tagline: 'Calm • Logical • Focused',
    personality: 'Calm, logical and focused. Kai is precise, thoughtful and great at problem solving.',
    voice: 'Calm masculine voice',
  },
};

export default function AnimatedCharacter({ character, state = 'idle', expression = 'Happy', small = false }) {
  const videoRef = useRef(null);
  const c = character;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = state === 'speaking' ? 1.25 : state === 'thinking' ? 0.8 : 1;
    v.play().catch(() => {});
  }, [state, c.id]);

  return (
    <div className={`anim-char ${small ? 'small' : ''} state-${state} expr-${expression.toLowerCase()}`}>
      <div className="char-glow" />
      <video
        key={c.id}
        ref={videoRef}
        className="char-video"
        src={c.video}
        poster={c.img}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label={`${c.name}, animated AI companion`}
      />
      <div className="char-ring" />
    </div>
  );
}
