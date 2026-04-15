"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "./utils";

export function ThemedSelect({
  value,
  onValueChange,
  options,
  isDark,
  placeholder = "Select…",
  className,
  id,
}: {
  value: string;
  onValueChange: (next: string) => void;
  options: string[];
  isDark: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
}) {
  const trigger = isDark
    ? "border-slate-600 bg-slate-700/60 text-slate-100 placeholder:text-slate-400"
    : "border-gray-300 bg-white text-gray-900 placeholder:text-gray-500";

  const content = cn(
    "backdrop-blur-2xl backdrop-saturate-150",
    isDark
      ? "border-white/25 bg-slate-950/40 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.22)] ring-1 ring-inset ring-white/15"
      : "border-white/50 bg-white/40 text-gray-900 shadow-[0_8px_32px_rgba(0,0,0,0.12),inset_0_1px_0_0_rgba(255,255,255,0.65)] ring-1 ring-inset ring-white/50",
  );

  const item = isDark
    ? "text-slate-100 data-[highlighted]:bg-white/15 data-[state=checked]:bg-white/10"
    : "text-gray-900 data-[highlighted]:bg-blue-500/15 data-[state=checked]:bg-blue-500/10";

  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} modal={false}>
      <SelectPrimitive.Trigger
        id={id}
        title={value || undefined}
        className={cn(
          "flex min-h-9 w-full min-w-0 items-center justify-between gap-2 rounded-[10px] border px-2.5 py-1.5 text-left text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50 [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1 [&>span:first-child]:truncate",
          trigger,
          className,
        )}
        aria-label={placeholder}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-70" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            "z-[2100] flex max-h-[min(200px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)] flex-col overflow-hidden rounded-[10px] border",
            content,
          )}
        >
          <SelectPrimitive.Viewport
            className={cn(
              "max-h-[min(200px,var(--radix-select-content-available-height))] min-h-0 flex-1 overflow-y-auto p-1 pr-1 [scrollbar-gutter:stable]",
              isDark ? "scrollbar-theme-dark" : "scrollbar-theme-light",
            )}
          >
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt}
                value={opt}
                className={cn(
                  "relative flex cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-2 text-[12px] outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
                  item,
                )}
              >
                <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-3.5 w-3.5" />
                  </SelectPrimitive.ItemIndicator>
                </span>
                <SelectPrimitive.ItemText>{opt}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
