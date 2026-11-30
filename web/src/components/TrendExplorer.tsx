"use client";

import { useState } from "react";
import type { KeywordTrend } from "@/types/keywords";
import TrendChart, { type TrendSeries } from "./TrendChart";

const MAX_SELECTED = 5; // 同時に重ねられる数
const INITIAL_SELECTED = 3; // 最初に選んでおく数(合計が多い順)
const COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed"];

// trends: 選べるキーワードと日別推移(合計が多い順)
export default function TrendExplorer({ trends }: { trends: KeywordTrend[] }) {
  const [selected, setSelected] = useState<string[]>(() =>
    trends.slice(0, INITIAL_SELECTED).map((t) => t.keyword),
  );

  // クリックで選択/解除。上限に達しているときは追加しない
  const toggle = (keyword: string) => {
    setSelected((prev) => {
      if (prev.includes(keyword)) return prev.filter((k) => k !== keyword);
      if (prev.length >= MAX_SELECTED) return prev;
      return [...prev, keyword];
    });
  };

  // 選んだ順に並べ、線の色も選んだ順で決める
  const selectedTrends = selected.flatMap((keyword) => {
    const trend = trends.find((t) => t.keyword === keyword);
    return trend ? [trend] : [];
  });

  const series: TrendSeries[] = selectedTrends.map((t, i) => ({
    key: `s${i}`,
    name: t.keyword,
    color: COLORS[i % COLORS.length],
  }));

  // グラフ用に「1日1行」へ組み替える(日付は全キーワードで共通)
  const dates = trends[0]?.points.map((p) => p.date) ?? [];
  const data = dates.map((date, dayIndex) => {
    const row: Record<string, string | number> = { date };
    selectedTrends.forEach((t, i) => {
      row[`s${i}`] = t.points[dayIndex].count;
    });
    return row;
  });

  return (
    <div>
      <TrendChart data={data} series={series} />
      <p>
        選択中 {selected.length} / {MAX_SELECTED}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {trends.map((t) => {
          const isSelected = selected.includes(t.keyword);
          return (
            <button
              key={t.keyword}
              type="button"
              onClick={() => toggle(t.keyword)}
              aria-pressed={isSelected}
              style={{
                padding: "4px 10px",
                borderRadius: 999,
                border: "1px solid #94a3b8",
                background: isSelected ? "#2563eb" : "transparent",
                color: isSelected ? "#fff" : "inherit",
                cursor: "pointer",
              }}
            >
              {t.keyword}
            </button>
          );
        })}
      </div>
    </div>
  );
}
