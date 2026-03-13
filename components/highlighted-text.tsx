"use client";

import { HighlightItem } from "@/lib/types";
import { cx, escapeRegExp } from "@/lib/utils";

type HighlightedTextProps = {
  text: string;
  highlights: HighlightItem[];
};

type Range = {
  start: number;
  end: number;
  highlight: HighlightItem;
};

function severityClass(severity: HighlightItem["severity"]) {
  if (severity === "high") {
    return "bg-gradient-to-r from-orange-300/28 via-amber-300/16 to-orange-200/12 text-white ring-1 ring-inset ring-orange-200/20 shadow-[0_10px_24px_rgba(249,115,22,0.16)]";
  }

  if (severity === "medium") {
    return "bg-gradient-to-r from-amber-300/24 via-yellow-200/16 to-amber-100/10 text-white ring-1 ring-inset ring-amber-200/18 shadow-[0_10px_22px_rgba(245,158,11,0.14)]";
  }

  return "bg-gradient-to-r from-sky-300/20 via-cyan-200/14 to-sky-100/10 text-white ring-1 ring-inset ring-sky-200/16 shadow-[0_10px_22px_rgba(56,189,248,0.12)]";
}

function buildRanges(text: string, highlights: HighlightItem[]) {
  const ranges: Range[] = [];

  for (const highlight of highlights) {
    if (!highlight.text.trim()) {
      continue;
    }

    const regex = new RegExp(escapeRegExp(highlight.text), "gi");
    let match: RegExpExecArray | null = regex.exec(text);

    while (match) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
        highlight
      });

      if (regex.lastIndex === match.index) {
        regex.lastIndex += 1;
      }

      match = regex.exec(text);
    }
  }

  return ranges;
}

export function HighlightedText({ text, highlights }: HighlightedTextProps) {
  const ranges = buildRanges(text, highlights);

  if (ranges.length === 0) {
    return <div className="whitespace-pre-wrap text-sm leading-7 text-slate-200">{text}</div>;
  }

  const boundaries = new Set<number>([0, text.length]);

  for (const range of ranges) {
    boundaries.add(range.start);
    boundaries.add(range.end);
  }

  const ordered = Array.from(boundaries).sort((left, right) => left - right);

  return (
    <div className="whitespace-pre-wrap text-sm leading-7 text-slate-200">
      {ordered.slice(0, -1).map((boundary, index) => {
        const nextBoundary = ordered[index + 1];
        const segment = text.slice(boundary, nextBoundary);
        const active = ranges.filter((range) => range.start <= boundary && range.end >= nextBoundary);

        if (!segment) {
          return null;
        }

        if (active.length === 0) {
          return <span key={`${boundary}-${nextBoundary}`}>{segment}</span>;
        }

        const reasons = Array.from(new Set(active.map((range) => range.highlight.reason)));
        const severity =
          active.some((range) => range.highlight.severity === "high")
            ? "high"
            : active.some((range) => range.highlight.severity === "medium")
              ? "medium"
              : "low";

        return (
          <mark
            key={`${boundary}-${nextBoundary}`}
            title={reasons.join(" ")}
            className={cx(
              "box-decoration-clone rounded-lg px-1.5 py-1 font-medium leading-[1.9] decoration-transparent",
              severityClass(severity)
            )}
          >
            {segment}
          </mark>
        );
      })}
    </div>
  );
}
