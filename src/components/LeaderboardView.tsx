import { useState } from 'react';
import { Award, Play, RotateCcw } from 'lucide-react';
import { SPEED_CONFIG } from '../data/emotions';
import { formatDuration, type LeaderboardEntry } from '../utils/leaderboard';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  onClearBoard: () => void;
  onStartGame: () => void;
}

export function LeaderboardView({
  entries,
  onClearBoard,
  onStartGame,
}: LeaderboardViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleConfirmClear = () => {
    onClearBoard();
    setConfirmClear(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10243E]">
            Class Leaderboard 分数排行榜
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Ranked by highest score, then fastest completion time for all 15 emotion words.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {entries.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-2 bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-1.5">
                <span className="text-xs font-medium text-[#9F1239] whitespace-nowrap">
                  Clear all records?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="px-2.5 py-1 rounded-lg bg-[#E11D48] text-white text-xs font-semibold hover:bg-[#BE123C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[#475569] text-xs font-semibold hover:text-[#10243E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#CBD8E8] bg-white hover:bg-[#F8FBFF] text-xs font-semibold text-[#475569] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Board</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Play Round</span>
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="bg-white border border-[#D8E4F2] rounded-2xl p-12 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EEF4FB] text-[#2563EB] flex items-center justify-center">
            <Award className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#10243E]">
              No scores recorded yet
            </h2>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              Complete a 15-word round to place the first student score on the classroom leaderboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Start First Round</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#D8E4F2] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Rank</th>
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5 text-right">Score</th>
                  <th className="py-3.5 px-5 text-right">Accuracy</th>
                  <th className="py-3.5 px-5 text-right">Time</th>
                  <th className="py-3.5 px-5">Speed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF4FB] text-sm">
                {entries.map((entry, idx) => {
                  const rank = idx + 1;
                  const rankLabel =
                    rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : `#${rank}`;
                  const rankHighlight =
                    rank === 1
                      ? 'text-[#B45309] font-bold'
                      : rank === 2
                        ? 'text-[#475569] font-bold'
                        : rank === 3
                          ? 'text-[#9A3412] font-bold'
                          : 'text-[#64748B] font-medium';

                  return (
                    <tr key={entry.id} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className={`py-3.5 px-5 font-mono-num ${rankHighlight}`}>
                        {rankLabel}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#10243E]">
                        {entry.studentName}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-num font-bold text-[#2563EB]">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-num text-[#334155]">
                        {entry.accuracy}%
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-num text-[#334155]">
                        {formatDuration(entry.elapsedSeconds)}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#64748B]">
                        {SPEED_CONFIG[entry.speedMode]?.label ?? entry.speedMode}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
