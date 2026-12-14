import { Award, CheckCircle2, Play, Trophy } from 'lucide-react';
import { EMOTIONS, TARGET_PER_EMOTION } from '../data/emotions';
import { formatDuration } from '../utils/leaderboard';
import { EmotionArtwork } from './EmotionArtwork';

interface RoundResult {
  studentName: string;
  baseScore: number;
  streakBonus: number;
  timeBonus: number;
  totalScore: number;
  accuracy: number;
  elapsedSeconds: number;
  rank: number;
}

interface VictoryModalProps {
  result: RoundResult;
  onPlayAgain: () => void;
  onNextStudent: () => void;
  onViewLeaderboard: () => void;
}

export function VictoryModal({
  result,
  onPlayAgain,
  onNextStudent,
  onViewLeaderboard,
}: VictoryModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-[620px] bg-white border border-[#D8E4F2] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>All 5 Pans Complete · 15 / 15 Words Sorted</span>
            </div>
            <h2
              id="victory-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#10243E]"
            >
              Great Job, {result.studentName}!
            </h2>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs text-[#64748B]">Class Rank</div>
            <div className="inline-flex items-center gap-1 font-mono-num text-xl font-bold text-[#2563EB]">
              <Trophy className="w-5 h-5" aria-hidden="true" />
              <span>#{result.rank}</span>
            </div>
          </div>
        </div>

        {/* Completed Emotion Words Summary */}
        <div className="rounded-2xl bg-[#F8FBFF] border border-[#E6EEF8] p-4 space-y-3">
          <div className="text-xs font-semibold text-[#475569]">
            Sorted Emotion Pans 分类收集成果
          </div>
          <div className="grid grid-cols-5 gap-2">
            {EMOTIONS.map((item) => (
              <div
                key={item.id}
                className="rounded-xl p-2 border text-center flex flex-col items-center gap-1.5"
                style={{
                  backgroundColor: item.cardBg,
                  borderColor: item.cardBorder,
                }}
              >
                <EmotionArtwork emotionId={item.id} sizeClass="w-11 h-11" />
                <div
                  className="font-display text-xs font-bold"
                  style={{ color: item.inkColor }}
                >
                  {item.word}
                </div>
                <div className="font-mono-num text-[11px] font-semibold text-[#059669]">
                  {TARGET_PER_EMOTION}/{TARGET_PER_EMOTION}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E6EEF8] p-3">
            <div className="text-xs text-[#64748B]">Total Score</div>
            <div className="font-mono-num text-xl font-bold text-[#2563EB] mt-0.5">
              {result.totalScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E6EEF8] p-3">
            <div className="text-xs text-[#64748B]">Accuracy</div>
            <div className="font-mono-num text-xl font-bold text-[#10243E] mt-0.5">
              {result.accuracy}%
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E6EEF8] p-3">
            <div className="text-xs text-[#64748B]">Time</div>
            <div className="font-mono-num text-xl font-bold text-[#10243E] mt-0.5">
              {formatDuration(result.elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E6EEF8] p-3">
            <div className="text-xs text-[#64748B]">Time Bonus</div>
            <div className="font-mono-num text-xl font-bold text-[#059669] mt-0.5">
              +{result.timeBonus}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#EEF4FB]">
          <button
            type="button"
            onClick={onViewLeaderboard}
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-sm font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Award className="w-4 h-4" aria-hidden="true" />
            <span>Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={onNextStudent}
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-sm font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Next Student</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}
