import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function DigitalClock() {
  const [hour12, setHour12] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  let ampm = '';

  if (hour12) {
    ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
  }

  const timeString = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  const dateString = now.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const dayString = now.toLocaleDateString('bn-BD', {
    weekday: 'long',
  });

  const timeZone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'Local Time';

  return (
    <div
      aria-label="স্থানীয় সময় ও তারিখ"
      className="pb-4 border-b border-[rgba(28,25,23,0.12)] flex flex-wrap items-end justify-between gap-4"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-[11px] tracking-[0.14em] uppercase accent-text">
            Local Chronometer
          </span>
          <span className="font-mono-tabular text-[11px] text-[#78716C] inline-flex items-center gap-1">
            <Globe className="w-3 h-3" />
            {timeZone}
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-serif-editorial text-4xl sm:text-[2.75rem] font-semibold leading-none tracking-tight text-[#1C1917] tabular-nums">
            {timeString}
          </span>
          {hour12 && (
            <span className="font-mono-tabular text-sm sm:text-base font-bold accent-text">
              {ampm}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 ml-auto">
        <div className="text-right">
          <p className="text-sm font-semibold text-[#1C1917]">{dayString}</p>
          <p className="font-mono-tabular text-xs text-[#78716C]">{dateString}</p>
        </div>

        <div className="flex items-center border border-[rgba(28,25,23,0.18)] rounded-[2px] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setHour12(true)}
            className={`px-2 py-1 text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
              hour12 ? 'bg-[#1C1917] text-white' : 'text-[#78716C] hover:text-[#1C1917]'
            }`}
          >
            12H
          </button>
          <button
            type="button"
            onClick={() => setHour12(false)}
            className={`px-2 py-1 text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
              !hour12 ? 'bg-[#1C1917] text-white' : 'text-[#78716C] hover:text-[#1C1917]'
            }`}
          >
            24H
          </button>
        </div>
      </div>
    </div>
  );
}
