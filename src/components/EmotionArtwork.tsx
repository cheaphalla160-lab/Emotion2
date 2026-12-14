import { useState } from 'react';
import { EMOTION_MAP, type EmotionId } from '../data/emotions';

interface EmotionArtworkProps {
  emotionId: EmotionId;
  className?: string;
  sizeClass?: string;
}

function FallbackEmotionSvg({ emotionId }: { emotionId: EmotionId }) {
  const emotion = EMOTION_MAP[emotionId];
  return (
    <svg
      viewBox="0 0 80 80"
      className="w-full h-full"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="34" fill={emotion.softBg} stroke={emotion.cardBorder} strokeWidth="3" />
      {emotionId === 'happy' && (
        <>
          <circle cx="29" cy="34" r="3.5" fill={emotion.inkColor} />
          <circle cx="51" cy="34" r="3.5" fill={emotion.inkColor} />
          <path d="M27 45 Q40 58 53 45" fill="none" stroke={emotion.inkColor} strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {emotionId === 'scared' && (
        <>
          <circle cx="29" cy="33" r="4.5" fill="#fff" stroke={emotion.inkColor} strokeWidth="2.5" />
          <circle cx="51" cy="33" r="4.5" fill="#fff" stroke={emotion.inkColor} strokeWidth="2.5" />
          <circle cx="29" cy="33" r="1.8" fill={emotion.inkColor} />
          <circle cx="51" cy="33" r="1.8" fill={emotion.inkColor} />
          <ellipse cx="40" cy="50" rx="5.5" ry="7" fill="none" stroke={emotion.inkColor} strokeWidth="3" />
        </>
      )}
      {emotionId === 'angry' && (
        <>
          <path d="M23 28 L34 33" stroke={emotion.inkColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M57 28 L46 33" stroke={emotion.inkColor} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="37" r="3" fill={emotion.inkColor} />
          <circle cx="51" cy="37" r="3" fill={emotion.inkColor} />
          <path d="M30 52 Q40 44 50 52" fill="none" stroke={emotion.inkColor} strokeWidth="3.2" strokeLinecap="round" />
        </>
      )}
      {emotionId === 'sad' && (
        <>
          <circle cx="29" cy="35" r="3.2" fill={emotion.inkColor} />
          <circle cx="51" cy="35" r="3.2" fill={emotion.inkColor} />
          <path d="M29 52 Q40 43 51 52" fill="none" stroke={emotion.inkColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M26 42 Q23 48 26 51 Q29 48 26 42 Z" fill="#38BDF8" />
        </>
      )}
      {emotionId === 'sleepy' && (
        <>
          <path d="M24 35 Q29 39 34 35" fill="none" stroke={emotion.inkColor} strokeWidth="3" strokeLinecap="round" />
          <path d="M46 35 Q51 39 56 35" fill="none" stroke={emotion.inkColor} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="40" cy="49" rx="4.5" ry="5.5" fill="none" stroke={emotion.inkColor} strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

export function EmotionArtwork({ emotionId, className = '', sizeClass = 'w-14 h-14' }: EmotionArtworkProps) {
  const [failed, setFailed] = useState(false);
  const emotion = EMOTION_MAP[emotionId];

  return (
    <div
      className={`relative overflow-hidden rounded-xl shrink-0 flex items-center justify-center select-none ${sizeClass} ${className}`}
      style={{ backgroundColor: emotion.softBg }}
    >
      {!failed ? (
        <img
          src={emotion.imageSrc}
          alt={`${emotion.word} emotion character`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <FallbackEmotionSvg emotionId={emotionId} />
      )}
    </div>
  );
}
