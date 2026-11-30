"use client"; // Rechartsはブラウザ側で動かすため

import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

// 1本の線の設定。key は data の列名、name は凡例に出すキーワード
export type TrendSeries = { key: string; name: string; color: string };

// data: 日付ごとの値。各線の値は series.key と同じ列名に入る / series: 描く線の一覧
export default function TrendChart({
  data,
  series,
}: {
  data: Record<string, string | number>[];
  series: TrendSeries[];
}) {
return (
    // ResponsiveContainer は親の高さが必要なので、高さを固定している
    <div style={{ width: "100%", height: 360, padding: "0 24px", boxSizing: "border-box" }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          {/* 横軸は「月-日」だけにして見やすくする(2026-11-30 → 11-30) */}
          <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
          {/* 作品数なので整数だけ表示する */}
          <YAxis allowDecimals={false} />
          <Tooltip itemSorter={(item) => (typeof item.value === "number" ? -item.value : 0)} />
          <Legend />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              dot
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
