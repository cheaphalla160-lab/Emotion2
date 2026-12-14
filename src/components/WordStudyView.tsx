import { useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import {
  EMOTIONS,
  SPEED_CONFIG,
  TOTAL_WORDS_TARGET,
  type EmotionItem,
  type SpeedMode,
} from '../data/emotions';
import { audioEngine } from '../utils/audio';
import { EmotionArtwork } from './EmotionArtwork';

interface WordStudyViewProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  speedMode: SpeedMode;
  onSpeedModeChange: (mode: SpeedMode) => void;
  onStartGame: () => void;
}

export function WordStudyView({
  studentName,
  onStudentNameChange,
  speedMode,
  onSpeedModeChange,
  onStartGame,
}: WordStudyViewProps) {
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);

  const handleListenCard = (item: EmotionItem) => {
    setActivePreviewId(item.id);
    audioEngine.playCatchSfx(item.id);
    audioEngine.speakEnglish(`${item.word}. ${item.example}`, 0.9);
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 py-8 space-y-10">
      {/* Hero & Game Setup Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#D8E4F2] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="text-xs font-semibold tracking-wide text-[#2563EB]">
              Step 1 · Classroom Vocabulary Catch · 15 Words Total
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10243E] [text-wrap:balance]">
              Sort 15 Falling Emotion Words into the Right Pans
            </h1>
            <p className="text-[15px] leading-relaxed text-[#475569] max-w-2xl">
              Watch <strong className="font-semibold text-[#10243E]">happy</strong>,{' '}
              <strong className="font-semibold text-[#10243E]">scared</strong>,{' '}
              <strong className="font-semibold text-[#10243E]">angry</strong>,{' '}
              <strong className="font-semibold text-[#10243E]">sad</strong>, and{' '}
              <strong className="font-semibold text-[#10243E]">sleepy</strong> float down from the sky.
              Touch and move each emotion into its matching pan to collect{' '}
              <strong className="font-semibold text-[#10243E]">3 in each pan</strong> (15 total)!
            </p>
          </div>

          <div className="space-y-5 pt-2 border-t border-[#E6EEF8]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="student-name-input"
                  className="block text-sm font-semibold text-[#10243E] mb-1.5"
                >
                  Student Name 姓名 / 英文名
                </label>
                <input
                  id="student-name-input"
                  type="text"
                  maxLength={24}
                  value={studentName}
                  onChange={(e) => onStudentNameChange(e.target.value)}
                  placeholder="e.g. Lily / Alex"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD8E8] bg-[#F8FBFF] text-[#10243E] placeholder:text-[#94A3B8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                />
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#10243E] mb-1.5">
                  Falling Speed 难度速度
                </span>
                <div
                  role="group"
                  aria-label="Falling speed selection"
                  className="grid grid-cols-3 gap-1 p-1 h-11 bg-[#EEF4FB] rounded-xl border border-[#D8E4F2]"
                >
                  {(['gentle', 'standard', 'fast'] as SpeedMode[]).map((mode) => {
                    const active = speedMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onSpeedModeChange(mode)}
                        className={`rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-[#10243E] shadow-xs border border-[#D8E4F2]'
                            : 'text-[#475569] hover:text-[#10243E]'
                        }`}
                      >
                        {SPEED_CONFIG[mode].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#64748B]">
                Goal: 3 × 5 emotions = {TOTAL_WORDS_TARGET} words · Speed:{' '}
                {SPEED_CONFIG[speedMode].zhLabel}
              </div>
              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Start Catching Game</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Collection Goal Preview */}
        <div className="lg:col-span-5 bg-white border border-[#D8E4F2] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#10243E]">
                5 Emotion Pans 分类目标
              </h2>
              <span className="font-mono-num text-sm font-semibold text-[#2563EB]">
                15 / 15
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Move 3 matching emotion words into each pan.
            </p>
          </div>

          <div className="space-y-2.5">
            {EMOTIONS.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border"
                style={{
                  backgroundColor: item.cardBg,
                  borderColor: item.cardBorder,
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EmotionArtwork emotionId={item.id} sizeClass="w-9 h-9" />
                  <div className="min-w-0">
                    <div
                      className="font-display text-sm font-bold leading-tight"
                      style={{ color: item.inkColor }}
                    >
                      {item.word}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {item.zhLabel}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {[0, 1, 2].map((slot) => (
                    <span
                      key={slot}
                      className="w-4 h-4 rounded-full border-2 border-dashed"
                      style={{ borderColor: item.accentColor }}
                      aria-hidden="true"
                    />
                  ))}
                  <span
                    className="font-mono-num text-xs font-bold ml-1.5"
                    style={{ color: item.inkColor }}
                  >
                    ×3
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-[#64748B] leading-relaxed">
            Tip: Touch and drag any falling emotion word into its matching pan (or tap the word, then tap the right pan).
          </div>
        </div>
      </section>

      {/* Interactive Word Study Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#10243E]">
              Word Warm-Up 课前听音认词
            </h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Click any character card to hear its English pronunciation and example sentence.
            </p>
          </div>
          <span className="text-xs text-[#64748B]">
            5 Core Emotion Words · Audio + Visual
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {EMOTIONS.map((item) => {
            const isSelected = activePreviewId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleListenCard(item)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  isSelected ? 'ring-2 ring-[#2563EB] -translate-y-0.5' : 'hover:-translate-y-0.5'
                }`}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: isSelected ? '#2563EB' : '#D8E4F2',
                }}
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <EmotionArtwork
                      emotionId={item.id}
                      sizeClass="w-20 h-20"
                      className="border border-[#E6EEF8]"
                    />
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0"
                      style={{
                        backgroundColor: item.softBg,
                        color: item.inkColor,
                      }}
                      aria-hidden="true"
                    >
                      <Volume2 className="w-4 h-4" />
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="font-display text-2xl font-bold tracking-tight"
                        style={{ color: item.inkColor }}
                      >
                        {item.word}
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {item.zhLabel}
                      </span>
                    </div>
                    <div className="font-mono-num text-xs text-[#64748B] mt-0.5">
                      {item.phonetic}
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#475569] pt-2 border-t border-[#EEF4FB]">
                  “{item.example}”
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
