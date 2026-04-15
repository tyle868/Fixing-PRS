"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "./utils";
import { buttonVariants } from "./button";

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const PERIODS = ["AM", "PM"] as const;

function parseHHMM(value: string): { h: number; m: number } {
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) {
    const d = new Date();
    return { h: d.getHours(), m: d.getMinutes() };
  }
  const hh = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return { h: 0, m: 0 };
  return { h: hh, m: mm };
}

function toHHMM(h24: number, minutes: number): string {
  return `${String(h24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function to12h(h24: number): { hour12: number; period: "AM" | "PM" } {
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  let hour12 = h24 % 12;
  if (hour12 === 0) hour12 = 12;
  return { hour12, period };
}

function from12h(hour12: number, minutes: number, period: "AM" | "PM"): string {
  let h24: number;
  if (period === "AM") {
    h24 = hour12 === 12 ? 0 : hour12;
  } else {
    h24 = hour12 === 12 ? 12 : hour12 + 12;
  }
  return toHHMM(h24, minutes);
}

function formatDisplay(value: string): string {
  const { h, m } = parseHHMM(value);
  const { hour12, period } = to12h(h);
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

type ColumnProps = {
  scrollClass: string;
  borderClass: string;
  innerRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
};

function ScrollColumn({ scrollClass, borderClass, innerRef, children }: ColumnProps) {
  return (
    <div
      ref={innerRef}
      className={cn(
        "max-h-[100px] min-w-[1.625rem] overflow-y-auto rounded-sm border py-0.5",
        borderClass,
        scrollClass,
      )}
    >
      {children}
    </div>
  );
}

type CellProps = {
  label: string;
  selected: boolean;
  isDark: boolean;
  onPick: () => void;
};

function TimeCell({ label, selected, isDark, onPick }: CellProps) {
  return (
    <button
      type="button"
      data-selected={selected ? "true" : undefined}
      onClick={onPick}
      className={cn(
        "flex w-full items-center justify-center rounded px-1 py-0.5 text-[10px] leading-tight tabular-nums transition-colors",
        selected
          ? "bg-blue-600/95 font-medium text-white shadow-sm shadow-blue-900/40"
          : isDark
            ? "text-slate-100 hover:bg-white/12"
            : "text-gray-800 hover:bg-black/5",
      )}
    >
      {label}
    </button>
  );
}

export function TimePicker({
  value,
  onChange,
  isDark,
  className,
}: {
  value: string;
  onChange: (nextHHMM: string) => void;
  isDark: boolean;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const hourColRef = React.useRef<HTMLDivElement>(null);
  const minuteColRef = React.useRef<HTMLDivElement>(null);
  const periodColRef = React.useRef<HTMLDivElement>(null);

  const { h, m } = parseHHMM(value);
  const { hour12, period } = to12h(h);

  const shellClass = isDark
    ? "bg-slate-700/60 border-slate-600 text-slate-100"
    : "bg-white border-gray-300 text-gray-900";

  const popoverGlass = cn(
    "backdrop-blur-2xl backdrop-saturate-150",
    isDark
      ? "border border-white/25 bg-slate-950/40 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.22)] ring-1 ring-inset ring-white/15"
      : "border border-white/50 bg-white/40 text-gray-900 shadow-[0_8px_32px_rgba(0,0,0,0.12),inset_0_1px_0_0_rgba(255,255,255,0.65)] ring-1 ring-inset ring-white/50",
  );

  const iconBtn = isDark
    ? "border-slate-500 bg-slate-800/80 text-slate-100 hover:bg-slate-700"
    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50";

  const scrollClass = isDark ? "scrollbar-theme-dark" : "scrollbar-theme-light";
  const columnBorder = isDark ? "border-white/20" : "border-gray-300/45";

  React.useLayoutEffect(() => {
    if (!open) return;
    const scrollSelected = (container: HTMLDivElement | null) => {
      const el = container?.querySelector('[data-selected="true"]');
      el?.scrollIntoView({ block: "center" });
    };
    scrollSelected(hourColRef.current);
    scrollSelected(minuteColRef.current);
    scrollSelected(periodColRef.current);
  }, [open, value]);

  function applyCurrentLocalTime() {
    const d = new Date();
    onChange(toHHMM(d.getHours(), d.getMinutes()));
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          "flex w-full min-w-0 items-stretch rounded-[10px] border",
          shellClass,
          className,
        )}
      >
        <div className="min-w-0 flex-1 px-3 py-1.5 text-[12px] tabular-nums flex items-center">
          <span className="truncate">{formatDisplay(value)}</span>
        </div>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Open time picker"
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "shrink-0 rounded-none rounded-r-[9px] border-0 border-l",
              iconBtn,
            )}
          >
            <Clock className="h-4 w-4" />
          </button>
        </PopoverTrigger>
      </div>
      <PopoverContent
        align="end"
        side="top"
        sideOffset={8}
        collisionPadding={16}
        className={cn(
          "w-auto max-w-[min(100vw-2rem,140px)] p-1 shadow-none",
          popoverGlass,
        )}
      >
        <div className="flex gap-1">
          <ScrollColumn scrollClass={scrollClass} borderClass={columnBorder} innerRef={hourColRef}>
            {HOURS_12.map((hr) => (
              <TimeCell
                key={hr}
                label={String(hr)}
                selected={hour12 === hr}
                isDark={isDark}
                onPick={() => onChange(from12h(hr, m, period))}
              />
            ))}
          </ScrollColumn>
          <ScrollColumn scrollClass={scrollClass} borderClass={columnBorder} innerRef={minuteColRef}>
            {MINUTES.map((min) => (
              <TimeCell
                key={min}
                label={String(min).padStart(2, "0")}
                selected={m === min}
                isDark={isDark}
                onPick={() => onChange(from12h(hour12, min, period))}
              />
            ))}
          </ScrollColumn>
          <ScrollColumn scrollClass={scrollClass} borderClass={columnBorder} innerRef={periodColRef}>
            {PERIODS.map((p) => (
              <TimeCell
                key={p}
                label={p}
                selected={period === p}
                isDark={isDark}
                onPick={() => onChange(from12h(hour12, m, p))}
              />
            ))}
          </ScrollColumn>
        </div>
        <div className="relative z-10 flex items-center justify-end px-0.5 pt-0.5">
          <button
            type="button"
            title="Set time to the current time"
            className={cn(
              "cursor-pointer rounded px-1.5 py-1 text-[10px] leading-tight underline outline-offset-2",
              isDark ? "text-sky-300 hover:bg-white/10" : "text-sky-600 hover:bg-black/5",
            )}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              applyCurrentLocalTime();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                applyCurrentLocalTime();
              }
            }}
          >
            Now
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
