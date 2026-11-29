"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { KeywordCountWithChange } from "@/types/keywords";

type Props = { data: KeywordCountWithChange[] };

export default function KeywordBarChart({ data }: Props) {
  return (
    <div style={{ width: "100%", height: data.length * 28 + 40 }}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ left: 16, right: 16 }}
        >
          {/* 横軸にキーワードの出現数を表示する */}
          <XAxis type="number" />

          {/* 縦軸にキーワード名を表示する */}
          <YAxis
            type="category"
            dataKey="keyword"
            width={120}
            interval={0}
          />

          {/* 棒にカーソルを合わせたときに表示する内容 */}
          <Tooltip
            content={({ active, payload }) => {
              // カーソルが棒から外れているか、表示データがなければ何も表示しない
              if (!active || !payload?.length) return null;

              // カーソルを合わせた棒に対応するキーワードのデータを取得する
              const item = payload[0].payload as KeywordCountWithChange;

              return (
                <div className="rounded border bg-white p-3 text-base shadow">
                  {/* キーワード名と、当日の出現数を表示する */}
                  <p className="font-medium">{item.keyword}</p>
                  <p>出現数: {item.count}件</p>

                  {/* 前日データがなければ「—」、あれば出現数の増減を表示する */}
                  <p>
                    前日比:{" "}
                    {item.change === null
                      ? "—"
                      : `${item.change > 0 ? "+" : ""}${item.change}件`}
                  </p>
                </div>
              );
            }}
          />

          {/* キーワードごとの出現数を棒で表示する */}
          <Bar dataKey="count" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
