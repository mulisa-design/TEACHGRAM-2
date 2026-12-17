import { Flame, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';

interface StudyPulseCardProps {
  checksPassedCount: number;
  friendsCount: number;
  focusSessionsCompleted: number;
  onCompleteFocusSession: () => void;
}

const PRESETS_SECONDS: { label: string; seconds: number }[] = [
  { label: '25m', seconds: 25 * 60 },
  { label: '15m', seconds: 15 * 60 },
  { label: '5m', seconds: 5 * 60 },
];

export function StudyPulseCard({
  checksPassedCount,
  friendsCount,
  focusSessionsCompleted,
  onCompleteFocusSession,
}: StudyPulseCardProps) {
  const [presetSeconds, setPresetSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteFocusSession();
          return presetSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, presetSeconds, onCompleteFocusSession]);

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const masteryXp =
    checksPassedCount * 25 + focusSessionsCompleted * 20 + friendsCount * 10;

  return (
    <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
          <Timer className="w-4 h-4 text-blue-600" aria-hidden="true" />
          <span>Study Focus Mode</span>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-amber-700 tabular-nums">
          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{masteryXp} XP</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums tracking-tight">
          {mins}:{secs}
        </div>
        <div className="flex items-center gap-1">
          {PRESETS_SECONDS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setRunning(false);
                setPresetSeconds(p.seconds);
                setRemainingSeconds(p.seconds);
              }}
              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer ${
                presetSeconds === p.seconds
                  ? 'bg-neutral-900 text-white'
                  : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer"
          >
            {running ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Start Focus</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setRemainingSeconds(presetSeconds);
            }}
            aria-label="Reset focus timer"
            className="p-1.5 bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-700 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="text-[11px] text-neutral-500 tabular-nums">
          {focusSessionsCompleted} session{focusSessionsCompleted === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}
