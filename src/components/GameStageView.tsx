import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EMOTIONS,
  EMOTION_MAP,
  SKY_BACKDROP_SRC,
  SPEED_CONFIG,
  TARGET_PER_EMOTION,
  TOTAL_WORDS_TARGET,
  type EmotionId,
  type SpeedMode,
} from '../data/emotions';
import { audioEngine } from '../utils/audio';
import { formatDuration } from '../utils/leaderboard';
import { EmotionArtwork } from './EmotionArtwork';

interface FallingToken {
  id: number;
  emotionId: EmotionId;
  xPct: number; // 10..88%
  yPx: number;
  swayPhase: number;
  swayAmp: number;
  speedMult: number;
}

interface FloatingFeedback {
  id: number;
  xPx: number;
  yPx: number;
  text: string;
  tone: 'positive' | 'warning';
}

interface ActiveDrag {
  tokenId: number;
  emotionId: EmotionId;
  pointerId: number;
  xPx: number;
  yPx: number;
  startClientX: number;
  startClientY: number;
  hasMoved: boolean;
}

export interface CompletedRoundSummary {
  studentName: string;
  baseScore: number;
  streakBonus: number;
  timeBonus: number;
  totalScore: number;
  accuracy: number;
  elapsedSeconds: number;
  speedMode: SpeedMode;
}

interface GameStageViewProps {
  studentName: string;
  speedMode: SpeedMode;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onExitToStudy: () => void;
  onRoundComplete: (summary: CompletedRoundSummary) => void;
}

const INITIAL_COUNTS: Record<EmotionId, number> = {
  happy: 0,
  scared: 0,
  angry: 0,
  sad: 0,
  sleepy: 0,
};

export function GameStageView({
  studentName,
  speedMode,
  musicEnabled,
  sfxEnabled,
  onToggleMusic,
  onToggleSfx,
  onExitToStudy,
  onRoundComplete,
}: GameStageViewProps) {
  const playfieldRef = useRef<HTMLDivElement | null>(null);
  const skyRef = useRef<HTMLDivElement | null>(null);
  const panRefs = useRef<Record<EmotionId, HTMLButtonElement | null>>({
    happy: null,
    scared: null,
    angry: null,
    sad: null,
    sleepy: null,
  });

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const nextTokenIdRef = useRef<number>(1);
  const nextPopupIdRef = useRef<number>(1);

  const tokensRef = useRef<FallingToken[]>([]);
  const dragRef = useRef<ActiveDrag | null>(null);
  const countsRef = useRef<Record<EmotionId, number>>({ ...INITIAL_COUNTS });
  const scoreRef = useRef<number>(0);
  const baseScoreRef = useRef<number>(0);
  const streakBonusRef = useRef<number>(0);
  const streakRef = useRef<number>(0);
  const attemptsRef = useRef<number>(0);
  const elapsedMsRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);
  const pausedRef = useRef<boolean>(false);

  const [tokens, setTokens] = useState<FallingToken[]>([]);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [selectedTokenId, setSelectedTokenId] = useState<number | null>(null);
  const [hoveredPanId, setHoveredPanId] = useState<EmotionId | null>(null);
  const [bouncedPanId, setBouncedPanId] = useState<EmotionId | null>(null);
  const [wrongPanId, setWrongPanId] = useState<EmotionId | null>(null);

  const [counts, setCounts] = useState<Record<EmotionId, number>>({ ...INITIAL_COUNTS });
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [popups, setPopups] = useState<FloatingFeedback[]>([]);
  const [statusCue, setStatusCue] = useState<string>(
    'Touch an emotion word and drag it into the matching pan (3 in each pan)!'
  );
  const [backdropFailed, setBackdropFailed] = useState<boolean>(false);

  const totalCaught =
    counts.happy + counts.scared + counts.angry + counts.sad + counts.sleepy;

  const addPopupAtClient = useCallback(
    (clientX: number, clientY: number, text: string, tone: 'positive' | 'warning') => {
      const pf = playfieldRef.current;
      if (!pf) return;
      const rect = pf.getBoundingClientRect();
      const xPx = Math.max(60, Math.min(rect.width - 60, clientX - rect.left));
      const yPx = Math.max(48, clientY - rect.top - 24);
      const id = nextPopupIdRef.current++;
      setPopups((prev) => [...prev.slice(-6), { id, xPx, yPx, text, tone }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 820);
    },
    []
  );

  const addPopupAbovePan = useCallback(
    (panId: EmotionId, text: string, tone: 'positive' | 'warning') => {
      const panEl = panRefs.current[panId];
      if (!panEl) return;
      const rect = panEl.getBoundingClientRect();
      addPopupAtClient(rect.left + rect.width / 2, rect.top, text, tone);
    },
    [addPopupAtClient]
  );

  const findPanAtPoint = useCallback((clientX: number, clientY: number): EmotionId | null => {
    const pad = 10;
    for (const item of EMOTIONS) {
      const el = panRefs.current[item.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      ) {
        return item.id;
      }
    }
    return null;
  }, []);

  const pickNextEmotion = useCallback((): EmotionId | null => {
    const current = countsRef.current;
    const needed = EMOTIONS.filter((e) => current[e.id] < TARGET_PER_EMOTION);
    if (needed.length === 0) return null;

    const full = EMOTIONS.filter((e) => current[e.id] >= TARGET_PER_EMOTION);
    if (full.length > 0 && Math.random() < 0.14) {
      return full[Math.floor(Math.random() * full.length)].id;
    }

    const weighted: EmotionId[] = [];
    needed.forEach((item) => {
      const remaining = TARGET_PER_EMOTION - current[item.id];
      for (let i = 0; i < remaining; i++) {
        weighted.push(item.id);
      }
    });
    return weighted[Math.floor(Math.random() * weighted.length)];
  }, []);

  const spawnToken = useCallback(() => {
    const emotionId = pickNextEmotion();
    if (!emotionId) return;

    const cfg = SPEED_CONFIG[speedMode];
    if (tokensRef.current.length >= cfg.maxOnScreen) return;

    const nearTop = tokensRef.current.filter((t) => t.yPx < 130);
    let candidateX = 12 + Math.random() * 76;
    for (let attempt = 0; attempt < 6; attempt++) {
      const tryX = 11 + Math.random() * 78;
      if (nearTop.every((t) => Math.abs(t.xPct - tryX) > 14)) {
        candidateX = tryX;
        break;
      }
    }

    const token: FallingToken = {
      id: nextTokenIdRef.current++,
      emotionId,
      xPct: candidateX,
      yPx: -72,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 1.0 + Math.random() * 1.2,
      speedMult: 0.88 + Math.random() * 0.22,
    };

    tokensRef.current = [...tokensRef.current, token];
  }, [pickNextEmotion, speedMode]);

  const placeTokenInPan = useCallback(
    (tokenId: number, targetPanId: EmotionId) => {
      if (finishedRef.current || pausedRef.current) return;

      const token = tokensRef.current.find((t) => t.id === tokenId);
      if (!token) return;

      const tokenEmotion = EMOTION_MAP[token.emotionId];
      const targetPan = EMOTION_MAP[targetPanId];

      setSelectedTokenId(null);

      // Wrong pan!
      if (token.emotionId !== targetPanId) {
        attemptsRef.current += 1;
        streakRef.current = 0;
        setStreak(0);
        audioEngine.playFullWarningSfx();
        setWrongPanId(targetPanId);
        window.setTimeout(() => {
          setWrongPanId((cur) => (cur === targetPanId ? null : cur));
        }, 320);

        // Return card cleanly to upper sky so student can try sorting it again
        tokensRef.current = tokensRef.current.map((t) =>
          t.id === tokenId ? { ...t, yPx: Math.min(t.yPx, 170) } : t
        );
        setTokens([...tokensRef.current]);

        addPopupAbovePan(
          targetPanId,
          `That's ${tokenEmotion.word}, not ${targetPan.word}!`,
          'warning'
        );
        setStatusCue(
          `Oops! "${tokenEmotion.word}" belongs in the "${tokenEmotion.word}" pan, not "${targetPan.word}".`
        );
        return;
      }

      // Matching pan, check if already 3/3
      const currentCount = countsRef.current[targetPanId];
      if (currentCount >= TARGET_PER_EMOTION) {
        tokensRef.current = tokensRef.current.filter((t) => t.id !== tokenId);
        setTokens([...tokensRef.current]);
        audioEngine.playFullWarningSfx();
        addPopupAbovePan(targetPanId, `${targetPan.word} 3/3 已满`, 'warning');
        setStatusCue(`"${targetPan.word}" pan already has 3/3 — sort the other emotions!`);
        return;
      }

      // Correct match! Remove from sky & add into pan
      tokensRef.current = tokensRef.current.filter((t) => t.id !== tokenId);
      setTokens([...tokensRef.current]);

      attemptsRef.current += 1;
      const newCount = currentCount + 1;
      countsRef.current = {
        ...countsRef.current,
        [targetPanId]: newCount,
      };
      setCounts({ ...countsRef.current });

      streakRef.current += 1;
      setStreak(streakRef.current);

      const heightBonus = token.yPx < 170 ? 30 : token.yPx < 290 ? 15 : 0;
      const basePts = 100 + heightBonus;
      const comboPts = Math.min(100, (streakRef.current - 1) * 20);
      baseScoreRef.current += basePts;
      streakBonusRef.current += comboPts;
      scoreRef.current = baseScoreRef.current + streakBonusRef.current;
      setScore(scoreRef.current);

      setBouncedPanId(targetPanId);
      window.setTimeout(() => {
        setBouncedPanId((cur) => (cur === targetPanId ? null : cur));
      }, 240);

      const ptsLabel =
        comboPts > 0
          ? `+${basePts + comboPts} · ${targetPan.word}!`
          : `+${basePts} · ${targetPan.word}!`;
      addPopupAbovePan(targetPanId, ptsLabel, 'positive');
      setStatusCue(
        `Great! Placed "${targetPan.word}" (${targetPan.zhLabel}) into its pan — ${newCount}/${TARGET_PER_EMOTION}`
      );

      audioEngine.speakEnglish(targetPan.word, 0.92);
      if (newCount === TARGET_PER_EMOTION) {
        audioEngine.playCategoryCompleteSfx();
      } else {
        audioEngine.playCatchSfx(targetPanId);
      }

      const updatedTotal =
        countsRef.current.happy +
        countsRef.current.scared +
        countsRef.current.angry +
        countsRef.current.sad +
        countsRef.current.sleepy;

      if (updatedTotal >= TOTAL_WORDS_TARGET) {
        finishedRef.current = true;
        dragRef.current = null;
        setActiveDrag(null);
        setHoveredPanId(null);
        audioEngine.stopMusic();
        audioEngine.playVictoryFanfare();
        window.setTimeout(() => {
          audioEngine.speakEnglish('Awesome! All fifteen emotion words sorted!', 0.94);
        }, 380);

        const finalSecs = Math.max(1, Math.round(elapsedMsRef.current / 1000));
        const timeBonus = Math.max(20, Math.round((120 - finalSecs) * 5));
        const accuracy = Math.min(
          100,
          Math.round((TOTAL_WORDS_TARGET / Math.max(TOTAL_WORDS_TARGET, attemptsRef.current)) * 100)
        );
        const totalScore = baseScoreRef.current + streakBonusRef.current + timeBonus;

        window.setTimeout(() => {
          onRoundComplete({
            studentName: studentName.trim() || 'Guest Student',
            baseScore: baseScoreRef.current,
            streakBonus: streakBonusRef.current,
            timeBonus,
            totalScore,
            accuracy,
            elapsedSeconds: finalSecs,
            speedMode,
          });
        }, 560);
      }
    },
    [addPopupAbovePan, onRoundComplete, speedMode, studentName]
  );

  const handleTokenPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    token: FallingToken
  ) => {
    if (finishedRef.current || pausedRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const pf = playfieldRef.current;
    if (!pf) return;
    const rect = pf.getBoundingClientRect();

    const drag: ActiveDrag = {
      tokenId: token.id,
      emotionId: token.emotionId,
      pointerId: e.pointerId,
      xPx: e.clientX - rect.left,
      yPx: e.clientY - rect.top,
      startClientX: e.clientX,
      startClientY: e.clientY,
      hasMoved: false,
    };

    dragRef.current = drag;
    setActiveDrag(drag);
    setSelectedTokenId(token.id);

    const emotion = EMOTION_MAP[token.emotionId];
    audioEngine.speakEnglish(emotion.word, 0.92);
    setStatusCue(`Moving "${emotion.word}" (${emotion.zhLabel}) — drop it into the "${emotion.word}" pan!`);
  };

  // Global pointer move & drop listeners for smooth drag across sky -> pans
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const pf = playfieldRef.current;
      if (!pf) return;
      const rect = pf.getBoundingClientRect();

      const movedDist = Math.hypot(
        e.clientX - current.startClientX,
        e.clientY - current.startClientY
      );
      const hasMoved = current.hasMoved || movedDist > 6;

      const updated: ActiveDrag = {
        ...current,
        xPx: e.clientX - rect.left,
        yPx: e.clientY - rect.top,
        hasMoved,
      };
      dragRef.current = updated;
      setActiveDrag(updated);
      setHoveredPanId(findPanAtPoint(e.clientX, e.clientY));
    };

    const onPointerUp = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      dragRef.current = null;
      setActiveDrag(null);
      setHoveredPanId(null);

      const dropPanId = findPanAtPoint(e.clientX, e.clientY);
      if (dropPanId) {
        placeTokenInPan(current.tokenId, dropPanId);
        return;
      }

      if (current.hasMoved) {
        // Released back inside sky: keep its new position gently clamped inside sky bounds
        const skyEl = skyRef.current;
        if (skyEl) {
          const skyRect = skyEl.getBoundingClientRect();
          const newXPct = Math.max(
            10,
            Math.min(88, ((e.clientX - skyRect.left) / skyRect.width) * 100)
          );
          const newYPx = Math.max(
            20,
            Math.min(skyRect.height - 90, e.clientY - skyRect.top - 24)
          );
          tokensRef.current = tokensRef.current.map((t) =>
            t.id === current.tokenId ? { ...t, xPct: newXPct, yPx: newYPx } : t
          );
          setTokens([...tokensRef.current]);
        }
        setSelectedTokenId(null);
      } else {
        // Quick tap: keep selected so student can tap the matching pan next
        const emotion = EMOTION_MAP[current.emotionId];
        setStatusCue(`Selected "${emotion.word}" — now tap the "${emotion.word}" pan below!`);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [findPanAtPoint, placeTokenInPan]);

  const resetRound = useCallback(() => {
    tokensRef.current = [];
    dragRef.current = null;
    countsRef.current = { ...INITIAL_COUNTS };
    scoreRef.current = 0;
    baseScoreRef.current = 0;
    streakBonusRef.current = 0;
    streakRef.current = 0;
    attemptsRef.current = 0;
    elapsedMsRef.current = 0;
    spawnTimerRef.current = 650;
    finishedRef.current = false;
    pausedRef.current = false;

    setTokens([]);
    setActiveDrag(null);
    setSelectedTokenId(null);
    setHoveredPanId(null);
    setCounts({ ...INITIAL_COUNTS });
    setScore(0);
    setStreak(0);
    setElapsedSeconds(0);
    setIsPaused(false);
    setPopups([]);
    setStatusCue('Touch an emotion word and drag it into the matching pan (3 in each pan)!');

    if (musicEnabled) {
      audioEngine.startMusic();
    }
    spawnToken();
  }, [musicEnabled, spawnToken]);

  useEffect(() => {
    if (musicEnabled) {
      audioEngine.startMusic();
    } else {
      audioEngine.stopMusic();
    }
    return () => {
      audioEngine.stopMusic();
    };
  }, [musicEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPaused((prev) => {
          const next = !prev;
          pausedRef.current = next;
          if (next) audioEngine.stopMusic();
          else if (musicEnabled && !finishedRef.current) audioEngine.startMusic();
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [musicEnabled]);

  // 60fps falling animation loop
  useEffect(() => {
    spawnToken();
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const rawDt = now - lastFrameRef.current;
      lastFrameRef.current = now;
      const dtMs = Math.min(rawDt, 50);
      const dtSec = dtMs / 1000;

      if (!pausedRef.current && !finishedRef.current) {
        elapsedMsRef.current += dtMs;
        const nextSecs = Math.floor(elapsedMsRef.current / 1000);
        setElapsedSeconds((prev) => (prev !== nextSecs ? nextSecs : prev));

        const cfg = SPEED_CONFIG[speedMode];
        spawnTimerRef.current += dtMs;
        if (spawnTimerRef.current >= cfg.spawnMs) {
          spawnTimerRef.current = 0;
          spawnToken();
        }

        const skyHeight = skyRef.current?.clientHeight ?? 430;
        const draggingId = dragRef.current?.tokenId ?? null;
        const nextTokens: FallingToken[] = [];

        for (const t of tokensRef.current) {
          if (t.id === draggingId) {
            nextTokens.push(t);
            continue;
          }

          const updatedY = t.yPx + cfg.fallPxPerSec * t.speedMult * dtSec;
          const updatedPhase = t.swayPhase + dtSec * 2.0;
          const swayX = Math.sin(updatedPhase) * t.swayAmp * dtSec * 3.2;
          const updatedX = Math.max(8, Math.min(88, t.xPct + swayX));

          if (updatedY < skyHeight + 24) {
            nextTokens.push({
              ...t,
              xPct: updatedX,
              yPx: updatedY,
              swayPhase: updatedPhase,
            });
          }
        }

        tokensRef.current = nextTokens;
        setTokens(nextTokens);
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [spawnToken, speedMode]);

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      if (next) {
        audioEngine.stopMusic();
      } else if (musicEnabled && !finishedRef.current) {
        audioEngine.startMusic();
      }
      return next;
    });
  };

  const handlePanClick = (panId: EmotionId) => {
    if (selectedTokenId !== null) {
      placeTokenInPan(selectedTokenId, panId);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 py-5 space-y-4">
      {/* Compact Stage HUD */}
      <div className="bg-white border border-[#D8E4F2] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <button
            type="button"
            onClick={onExitToStudy}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#10243E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Word Study</span>
          </button>

          <span className="text-[#CBD8E8]" aria-hidden="true">|</span>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#475569]">
            <span>
              Student: <strong className="font-semibold text-[#10243E]">{studentName || 'Guest'}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Sorted:{' '}
              <strong className="font-mono-num font-bold text-[#2563EB]">
                {totalCaught} / {TOTAL_WORDS_TARGET}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Score:{' '}
              <strong className="font-mono-num font-bold text-[#10243E]">
                {score.toLocaleString()}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Streak:{' '}
              <strong className="font-mono-num font-semibold text-[#059669]">
                {streak}×
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-[#334155]">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-pressed={musicEnabled}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              musicEnabled
                ? 'bg-[#EEF4FB] border-[#BFDBFE] text-[#1D4ED8]'
                : 'bg-white border-[#CBD8E8] text-[#64748B]'
            }`}
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-pressed={sfxEnabled}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              sfxEnabled
                ? 'bg-[#EEF4FB] border-[#BFDBFE] text-[#1D4ED8]'
                : 'bg-white border-[#CBD8E8] text-[#64748B]'
            }`}
          >
            {sfxEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{sfxEnabled ? 'Voice On' : 'Voice Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-xs font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPaused ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetRound}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-xs font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Unified Sky + 5 Emotion Pans Playfield */}
      <div
        ref={playfieldRef}
        className="relative rounded-3xl border border-[#CBD8E8] bg-white shadow-sm select-none touch-none"
      >
        {/* Sky Arena */}
        <div
          ref={skyRef}
          className="relative w-full h-[390px] sm:h-[430px] rounded-t-3xl overflow-hidden bg-gradient-to-b from-[#DDF1FF] via-[#EFF8FF] to-[#E6F4E7]"
        >
          {!backdropFailed && (
            <img
              src={SKY_BACKDROP_SRC}
              alt="Bright daytime sky over gentle green hills"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setBackdropFailed(true)}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#F8FCFF]/30 via-[#F8FCFF]/15 to-[#FFFFFF]/20 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex justify-center pt-3 px-4 pointer-events-none">
            <div className="bg-white/92 backdrop-blur-xs border border-[#D8E4F2] rounded-xl px-4 py-1.5 text-xs sm:text-sm font-medium text-[#10243E] shadow-xs">
              {statusCue}
            </div>
          </div>

          {/* Falling Emotion Cards */}
          {tokens.map((token) => {
            if (activeDrag && activeDrag.tokenId === token.id && activeDrag.hasMoved) {
              return null;
            }
            const emotion = EMOTION_MAP[token.emotionId];
            const isAlreadyFull = counts[token.emotionId] >= TARGET_PER_EMOTION;
            const isSelected = selectedTokenId === token.id;

            return (
              <button
                key={token.id}
                type="button"
                onPointerDown={(e) => handleTokenPointerDown(e, token)}
                style={{
                  left: `${token.xPct}%`,
                  transform: `translate3d(-50%, ${token.yPx}px, 0)`,
                  backgroundColor: emotion.cardBg,
                  borderColor: isSelected
                    ? '#2563EB'
                    : isAlreadyFull
                      ? '#CBD5E1'
                      : emotion.cardBorder,
                  opacity: isAlreadyFull ? 0.72 : 1,
                }}
                aria-label={`Drag ${emotion.word} to its pan`}
                className={`absolute top-0 z-20 flex items-center gap-2.5 px-3 py-2 rounded-2xl border-2 shadow-md transition-shadow cursor-grab active:cursor-grabbing touch-none focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                  isSelected ? 'ring-4 ring-[#2563EB]/30 shadow-lg' : 'hover:shadow-lg'
                }`}
              >
                <EmotionArtwork emotionId={token.emotionId} sizeClass="w-11 h-11 sm:w-12 sm:h-12" />
                <div className="text-left pr-1">
                  <div
                    className="font-display text-lg sm:text-xl font-extrabold leading-none tracking-tight"
                    style={{ color: emotion.inkColor }}
                  >
                    {emotion.word}
                  </div>
                  <div className="text-[11px] font-medium text-[#64748B] mt-0.5">
                    {isAlreadyFull ? '3/3 Full' : emotion.zhLabel}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Pause Overlay */}
          {isPaused && (
            <div className="absolute inset-0 z-40 bg-[#0F172A]/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white border border-[#D8E4F2] rounded-2xl p-6 text-center space-y-4 max-w-xs w-full shadow-xl">
                <h2 className="font-display text-xl font-bold text-[#10243E]">
                  Game Paused
                </h2>
                <p className="text-sm text-[#64748B]">
                  {totalCaught} of {TOTAL_WORDS_TARGET} emotion words sorted so far.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetRound}
                    className="h-10 px-4 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-sm font-semibold text-[#334155] cursor-pointer"
                  >
                    Restart
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="h-10 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                  >
                    Resume
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 5 Emotion Sorting Pans */}
        <section
          aria-label="5 Emotion Pans"
          className="bg-[#F3F8FE] border-t border-[#D8E4F2] rounded-b-3xl p-4 sm:p-5"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            {EMOTIONS.map((item) => {
              const count = counts[item.id];
              const isComplete = count >= TARGET_PER_EMOTION;
              const isHovered = hoveredPanId === item.id;
              const isBouncing = bouncedPanId === item.id;
              const isWrong = wrongPanId === item.id;

              return (
                <div key={item.id} className="relative pt-2">
                  {/* Pan Handle Accent */}
                  <div
                    className="mx-auto w-14 h-2.5 rounded-t-lg border-x-2 border-t-2 transition-colors"
                    style={{
                      backgroundColor: isHovered ? '#DBEAFE' : '#E2ECF7',
                      borderColor: isHovered ? '#2563EB' : '#B9CBE0',
                    }}
                    aria-hidden="true"
                  />

                  <button
                    ref={(el) => {
                      panRefs.current[item.id] = el;
                    }}
                    type="button"
                    onClick={() => handlePanClick(item.id)}
                    aria-label={`${item.word} pan (${count} of ${TARGET_PER_EMOTION})`}
                    className={`w-full text-left rounded-[22px] border-2 p-3 shadow-inner transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                      isBouncing ? 'animate-slot-bounce' : ''
                    } ${isHovered ? 'scale-[1.03] ring-4 ring-[#2563EB]/30' : ''} ${
                      isWrong ? 'ring-4 ring-[#E11D48]/35' : ''
                    }`}
                    style={{
                      backgroundColor: isComplete
                        ? item.softBg
                        : isHovered
                          ? '#EFF6FF'
                          : '#FFFFFF',
                      borderColor: isWrong
                        ? '#E11D48'
                        : isHovered
                          ? '#2563EB'
                          : isComplete
                            ? item.accentColor
                            : '#B9CBE0',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div>
                        <div
                          className="font-display text-base sm:text-lg font-extrabold leading-tight"
                          style={{ color: item.inkColor }}
                        >
                          {item.word}
                        </div>
                        <div className="text-[11px] text-[#64748B]">{item.zhLabel}</div>
                      </div>
                      <div className="flex items-center gap-1 font-mono-num text-xs font-bold shrink-0">
                        {isComplete && (
                          <Check className="w-4 h-4 text-[#059669]" aria-label="Complete" />
                        )}
                        <span style={{ color: isComplete ? '#059669' : item.inkColor }}>
                          {count}/{TARGET_PER_EMOTION}
                        </span>
                      </div>
                    </div>

                    {/* 3 Slots Inside This Pan */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slotIndex) => {
                        const filled = slotIndex < count;
                        return (
                          <div
                            key={slotIndex}
                            className="aspect-square rounded-xl border flex items-center justify-center overflow-hidden"
                            style={{
                              backgroundColor: filled ? item.cardBg : '#F8FBFF',
                              borderColor: filled ? item.cardBorder : '#CBD8E8',
                              borderStyle: filled ? 'solid' : 'dashed',
                            }}
                          >
                            {filled ? (
                              <EmotionArtwork emotionId={item.id} sizeClass="w-full h-full" />
                            ) : (
                              <span className="text-[10px] font-mono-num text-[#94A3B8]">
                                {slotIndex + 1}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dragged Card Floating Overlay (moves seamlessly from sky into any pan) */}
        {activeDrag && activeDrag.hasMoved && (
          <div
            style={{
              left: `${activeDrag.xPx}px`,
              top: `${activeDrag.yPx}px`,
              backgroundColor: EMOTION_MAP[activeDrag.emotionId].cardBg,
              borderColor: '#2563EB',
            }}
            className="absolute z-50 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border-2 shadow-2xl scale-105"
            aria-hidden="true"
          >
            <EmotionArtwork
              emotionId={activeDrag.emotionId}
              sizeClass="w-12 h-12"
            />
            <div className="text-left pr-1">
              <div
                className="font-display text-xl font-extrabold leading-none tracking-tight"
                style={{ color: EMOTION_MAP[activeDrag.emotionId].inkColor }}
              >
                {EMOTION_MAP[activeDrag.emotionId].word}
              </div>
              <div className="text-[11px] font-medium text-[#64748B] mt-0.5">
                {EMOTION_MAP[activeDrag.emotionId].zhLabel}
              </div>
            </div>
          </div>
        )}

        {/* Floating Score / Feedback Popups */}
        {popups.map((popup) => (
          <div
            key={popup.id}
            style={{
              left: `${popup.xPx}px`,
              top: `${popup.yPx}px`,
            }}
            className={`absolute z-50 pointer-events-none animate-float-pop font-display text-sm sm:text-base font-bold px-3 py-1 rounded-lg shadow-sm whitespace-nowrap ${
              popup.tone === 'positive'
                ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                : 'bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]'
            }`}
          >
            {popup.text}
          </div>
        ))}
      </div>
    </div>
  );
}
