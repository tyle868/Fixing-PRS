"use client";

import * as React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "./utils";
import { buttonVariants } from "./button";

function parseISODate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function toISODate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function DatePicker({
  value,
  onChange,
  isDark,
  className,
  placeholder = "Select date",
}: {
  value: string;
  onChange: (nextISODate: string) => void;
  isDark: boolean;
  className?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = parseISODate(value);
  const shellClass = isDark
    ? "bg-slate-700/60 border-slate-600 text-slate-100"
    : "bg-white border-gray-300 text-gray-900";

  const popoverClass = cn(
    "backdrop-blur-2xl backdrop-saturate-150 shadow-md outline-none",
    isDark
      ? "border-white/25 bg-slate-950/40 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.22)] ring-1 ring-inset ring-white/15"
      : "border-white/50 bg-white/40 text-gray-900 shadow-[0_8px_32px_rgba(0,0,0,0.12),inset_0_1px_0_0_rgba(255,255,255,0.65)] ring-1 ring-inset ring-white/50",
  );

  const iconBtn = isDark
    ? "border-slate-500 bg-slate-800/80 text-slate-100 hover:bg-slate-700"
    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          "flex w-full min-w-0 items-stretch rounded-[10px] border",
          shellClass,
          className,
        )}
      >
        <div
          className={cn(
            "min-w-0 flex-1 px-3 py-1.5 text-[12px] tabular-nums flex items-center",
            value ? "" : "opacity-70",
          )}
          aria-hidden
        >
          <span className="truncate">{value || placeholder}</span>
        </div>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Open calendar"
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "shrink-0 rounded-none rounded-r-[9px] border-0 border-l",
              iconBtn,
            )}
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
        </PopoverTrigger>
      </div>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={6}
        collisionPadding={16}
        className={cn("w-auto max-w-[min(100vw-2rem,280px)] p-2", popoverClass)}
      >
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => {
            if (!d) return;
            onChange(toISODate(d));
            setOpen(false);
          }}
          initialFocus
          className="p-2"
          classNames={{
            month: "flex flex-col gap-2",
            caption_label: "text-xs font-semibold px-8 text-center",
            head_cell: "text-muted-foreground rounded-md w-7 font-normal text-[0.7rem]",
            row: "flex w-full mt-1",
            day: cn(
              buttonVariants({ variant: "ghost" }),
              "size-7 p-0 text-xs font-normal aria-selected:opacity-100",
            ),
          }}
        />
        <div className="flex items-center justify-end px-1 pt-1">
          <button
            type="button"
            onClick={() => {
              onChange(toISODate(new Date()));
              setOpen(false);
            }}
            className={cn("text-[11px] underline", isDark ? "text-sky-300" : "text-sky-600")}
          >
            Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
