import { useState } from 'react';
import type { SpeedMode } from './data/emotions';
import { GameStageView, type CompletedRoundSummary } from './components/GameStageView';
import { LeaderboardView } from './components/LeaderboardView';
import { VictoryModal } from './components/VictoryModal';
import { WordStudyView } from './components/WordStudyView';
import { audioEngine } from './utils/audio';
import {
  clearLeaderboard,
  loadLeaderboard,
  saveLeaderboardEntry,
  type LeaderboardEntry,
} from './utils/leaderboard';

type AppView = 'study' | 'play' | 'leaderboard';

interface VictoryResultState extends CompletedRoundSummary {
  rank: number;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('study');
  const [studentName, setStudentName] = useState<string>('');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('standard');
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [roundKey, setRoundKey] = useState<number>(1);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [victoryResult, setVictoryResult] = useState<VictoryResultState | null>(null);

  const handleToggleMusic = () => {
    setMusicEnabled((prev) => {
      const next = !prev;
      audioEngine.setMusicEnabled(next);
      if (next && activeView === 'play' && !victoryResult) {
        audioEngine.startMusic();
      }
      return next;
    });
  };

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      audioEngine.setSfxEnabled(next);
      return next;
    });
  };

  const handleStartGame = () => {
    setVictoryResult(null);
    setRoundKey((k) => k + 1);
    setActiveView('play');
    if (musicEnabled) {
      audioEngine.startMusic();
    }
  };

  const handleNavigate = (view: AppView) => {
    if (view !== 'play') {
      audioEngine.stopMusic();
    }
    setVictoryResult(null);
    if (view === 'play') {
      setRoundKey((k) => k + 1);
      if (musicEnabled) {
        audioEngine.startMusic();
      }
    }
    setActiveView(view);
  };

  const handleRoundComplete = (summary: CompletedRoundSummary) => {
    const updated = saveLeaderboardEntry({
      studentName: summary.studentName,
      score: summary.totalScore,
      accuracy: summary.accuracy,
      elapsedSeconds: summary.elapsedSeconds,
      speedMode: summary.speedMode,
    });
    setLeaderboard(updated);

    const rankIndex = updated.findIndex(
      (entry) =>
        entry.studentName === summary.studentName &&
        entry.score === summary.totalScore &&
        entry.elapsedSeconds === summary.elapsedSeconds
    );
    setVictoryResult({
      ...summary,
      rank: rankIndex >= 0 ? rankIndex + 1 : 1,
    });
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboard());
  };

  const handleNextStudent = () => {
    setVictoryResult(null);
    setStudentName('');
    audioEngine.stopMusic();
    setActiveView('study');
  };

  const handleViewLeaderboardFromVictory = () => {
    setVictoryResult(null);
    audioEngine.stopMusic();
    setActiveView('leaderboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFF] text-[#10243E]">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-[#D8E4F2]">
        <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('study')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#10243E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Emotion Sky Catch
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 sm:gap-8 text-sm font-semibold"
          >
            <button
              type="button"
              onClick={() => handleNavigate('study')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'study'
                  ? 'border-[#2563EB] text-[#10243E]'
                  : 'border-transparent text-[#64748B] hover:text-[#10243E]'
              }`}
            >
              Word Study
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('play')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'play'
                  ? 'border-[#2563EB] text-[#10243E]'
                  : 'border-transparent text-[#64748B] hover:text-[#10243E]'
              }`}
            >
              Play Stage
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('leaderboard')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'leaderboard'
                  ? 'border-[#2563EB] text-[#10243E]'
                  : 'border-transparent text-[#64748B] hover:text-[#10243E]'
              }`}
            >
              Leaderboard
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartGame}
              className="h-10 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              Start Game
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeView === 'study' && (
          <WordStudyView
            studentName={studentName}
            onStudentNameChange={setStudentName}
            speedMode={speedMode}
            onSpeedModeChange={setSpeedMode}
            onStartGame={handleStartGame}
          />
        )}

        {activeView === 'play' && (
          <GameStageView
            key={roundKey}
            studentName={studentName.trim() || 'Guest Student'}
            speedMode={speedMode}
            musicEnabled={musicEnabled}
            sfxEnabled={sfxEnabled}
            onToggleMusic={handleToggleMusic}
            onToggleSfx={handleToggleSfx}
            onExitToStudy={() => handleNavigate('study')}
            onRoundComplete={handleRoundComplete}
          />
        )}

        {activeView === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            onClearBoard={handleClearLeaderboard}
            onStartGame={handleStartGame}
          />
        )}
      </main>

      {victoryResult && (
        <VictoryModal
          result={victoryResult}
          onPlayAgain={handleStartGame}
          onNextStudent={handleNextStudent}
          onViewLeaderboard={handleViewLeaderboardFromVictory}
        />
      )}
    </div>
  );
}
