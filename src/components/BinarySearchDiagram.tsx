import { useMemo, useState } from 'react';

const SORTED_VALUES = [4, 9, 15, 22, 31, 42, 56, 68, 74, 83, 91, 98];

export function BinarySearchDiagram() {
  const [target, setTarget] = useState<number>(74);
  const [stepLimit, setStepLimit] = useState<number>(1);

  const trace = useMemo(() => {
    const steps: { low: number; high: number; mid: number; value: number }[] = [];
    let low = 0;
    let high = SORTED_VALUES.length - 1;
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      const value = SORTED_VALUES[mid];
      steps.push({ low, high, mid, value });
      if (value === target) break;
      if (value < target) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return steps;
  }, [target]);

  const activeStepIndex = Math.min(stepLimit - 1, trace.length - 1);
  const current = trace[activeStepIndex];
  const found = current.value === target;

  const handleSelectTarget = (val: number) => {
    setTarget(val);
    setStepLimit(1);
  };

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-5 sm:p-6 flex flex-col justify-between select-none">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-sky-400">
            Interactive Trace · O(log₂ N)
          </p>
          <h4 className="font-display text-base sm:text-lg font-semibold text-white mt-0.5">
            Click any value below to run binary search
          </h4>
        </div>
        <div className="text-right font-mono tabular-nums text-xs text-slate-300 shrink-0">
          <div>Target: {target}</div>
          <div>
            Step {activeStepIndex + 1} / {trace.length}
          </div>
        </div>
      </div>

      {/* Sorted Array Visualization */}
      <div className="my-4">
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {SORTED_VALUES.map((val, idx) => {
            const inWindow = idx >= current.low && idx <= current.high;
            const isMid = idx === current.mid;
            const isMatch = isMid && found;

            let cellClass =
              'bg-slate-900 border-slate-800 text-slate-600 opacity-45';
            if (isMatch) {
              cellClass =
                'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold';
            } else if (isMid) {
              cellClass =
                'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold';
            } else if (inWindow) {
              cellClass =
                'bg-slate-800/90 border-slate-600 text-slate-100 hover:border-sky-400';
            }

            return (
              <button
                key={val}
                type="button"
                onClick={() => handleSelectTarget(val)}
                className={`border rounded-lg py-2.5 px-1 flex flex-col items-center justify-center transition-colors cursor-pointer ${cellClass}`}
                title={`Search for ${val}`}
              >
                <span className="font-mono tabular-nums text-xs sm:text-sm">
                  {val}
                </span>
                <span className="font-mono text-[10px] text-slate-400 mt-0.5">
                  [{idx}]
                </span>
              </button>
            );
          })}
        </div>

        {/* SVG Midpoint Pointer Bar */}
        <svg
          viewBox="0 0 600 44"
          className="w-full h-10 mt-2"
          aria-hidden="true"
        >
          <line
            x1="12"
            y1="14"
            x2="588"
            y2="14"
            stroke="#334155"
            strokeWidth="2"
          />
          <rect
            x={(current.low / SORTED_VALUES.length) * 576 + 12}
            y="10"
            width={Math.max(
              24,
              ((current.high - current.low + 1) / SORTED_VALUES.length) * 576
            )}
            height="8"
            rx="4"
            fill="#0284C7"
            fillOpacity="0.45"
          />
          <circle
            cx={((current.mid + 0.5) / SORTED_VALUES.length) * 576 + 12}
            cy="14"
            r="6"
            fill={found ? '#10B981' : '#38BDF8'}
          />
          <text
            x={((current.mid + 0.5) / SORTED_VALUES.length) * 576 + 12}
            y="36"
            textAnchor="middle"
            fill="#CBD5E1"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
          >
            mid={current.mid} ({current.value})
          </text>
        </svg>
      </div>

      {/* Step Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
        <p className="text-xs text-slate-300">
          {found
            ? `Found ${target} at index ${current.mid} in ${activeStepIndex + 1} comparison${activeStepIndex === 0 ? '' : 's'}.`
            : current.value < target
              ? `${current.value} < ${target}: discard left half [${current.low}..${current.mid}].`
              : `${current.value} > ${target}: discard right half [${current.mid}..${current.high}].`}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStepLimit((s) => Math.max(1, s - 1))}
            disabled={activeStepIndex === 0}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            Prev Step
          </button>
          <button
            type="button"
            onClick={() =>
              setStepLimit((s) => (s < trace.length ? s + 1 : 1))
            }
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-sky-600 text-white hover:bg-sky-500 whitespace-nowrap"
          >
            {activeStepIndex + 1 < trace.length ? 'Next Step' : 'Restart'}
          </button>
        </div>
      </div>
    </div>
  );
}
