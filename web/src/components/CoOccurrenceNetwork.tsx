"use client";

// 共起ネットワークをSVGで描く部品。
// 点に触れると、その点と関連する線を強調し、キーワードと作品数を表示する。
import { useState, type MouseEvent, type PointerEvent } from "react";
import { HEIGHT, WIDTH } from "@/lib/network-layout";
import type { PositionedEdge, PositionedNode } from "@/lib/network";

type Props = {
  nodes: PositionedNode[]; // 位置と半径が決まった点
  edges: PositionedEdge[]; // 両端の座標が決まった線
};

type HoveredItem =
  | { type: "node"; keyword: string; x: number; y: number }
  | { type: "edge"; edge: PositionedEdge; x: number; y: number };

function tooltipPosition(event: MouseEvent<SVGElement>) {
  const parent = event.currentTarget.ownerSVGElement?.parentElement?.getBoundingClientRect();
  if (!parent) return { x: 12, y: 12 };
  return { x: event.clientX - parent.left + 14, y: event.clientY - parent.top + 14 };
}

// キーボードで移動したときの、ツールチップの位置。
// フォーカスした点の右隣に出し、右に入りきらなければ左隣に出す。
const TOOLTIP_WIDTH = 240; // ツールチップのおおよその幅（px）

function nodeTooltipPosition(element: SVGElement) {
  const parent = element.ownerSVGElement?.parentElement?.getBoundingClientRect();
  if (!parent) return { x: 12, y: 12 };
  const rect = element.getBoundingClientRect();
  const fitsRight = rect.right - parent.left + 8 + TOOLTIP_WIDTH <= parent.width;
  return {
    x: fitsRight
      ? rect.right - parent.left + 8
      : Math.max(0, rect.left - parent.left - 8 - TOOLTIP_WIDTH),
    y: Math.max(0, rect.top - parent.top),
  };
}

export default function CoOccurrenceNetwork({ nodes, edges }: Props) {
  // いま触れている点または線と、ツールチップの表示位置を記録する。
  // 触れているもの（マウスが乗っている間だけ）
  const [hoverItem, setHovered] = useState<HoveredItem | null>(null);
  // クリックで固定したもの
  const [pinned, setPinned] = useState<HoveredItem | null>(null);
  // 固定したものがあれば、それだけを表示する。なければ、触れているもの
  const hovered = pinned ?? hoverItem;

  // マウスが外れたら強調を消す。タッチは、指を離すと外れた扱いになるので、除く。
  const handleLeave = (event: PointerEvent<SVGElement>) => {
    if (event.pointerType !== "touch") setHovered(null);
  };

  // 線の太さを決めるためのリフト値の最大値（線がなくても1以上になるようにする）。
  const maxLift = Math.max(...edges.map((e) => e.lift), 1);
  // 触れている点と、その点につながる点を調べる。
  const hoveredKeyword = hovered?.type === "node" ? hovered.keyword : null;
  const hoveredEdge = hovered?.type === "edge" ? hovered.edge : null;
  const connected = hoveredKeyword || hoveredEdge
    ? new Set([...(hoveredKeyword ? [hoveredKeyword] : []),
      ...(hoveredEdge ? [hoveredEdge.source, hoveredEdge.target] : []), ...edges
      .filter((e) => hoveredKeyword && (e.source === hoveredKeyword || e.target === hoveredKeyword))
      .flatMap((e) => [e.source, e.target])])
    : null;

  return (
    <div className="relative">
      {/* viewBoxで描画領域を決め、w-fullで画面幅に合わせて拡大縮小する。 */}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="キーワードの共起ネットワーク"
        onPointerLeave={handleLeave}
      >
        {/* 余白をタップしたら解除する背景。svg の最初の子要素にする */}
        <rect
          width={WIDTH}
          height={HEIGHT}
          fill="transparent"
            onPointerDown={() => {
              setHovered(null);
              setPinned(null);
            }}
        />
        {/* 線は点より先に描き、点の下に重ねる。 */}
        <g>
          {edges.map((e) => {
            const active = hoveredKeyword
              ? e.source === hoveredKeyword || e.target === hoveredKeyword
              : hoveredEdge === e;
            const edgeKey = `${e.source}-${e.target}`;
            return (
              <g key={edgeKey}>
                {/* 細い線にも触れやすいよう、透明な幅広の当たり判定を重ねる。 */}
                <line
                  x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                  stroke="transparent" strokeWidth={14} pointerEvents="stroke"
                  onPointerEnter={(event) => {
                    if (pinned) return; // 固定中は、線にも反応しない
                    setHovered({
                      type: "edge", edge: e, ...tooltipPosition(event),
                    });
                  }}
                  aria-label={`${e.source}と${e.target}、${e.count}作品、リフト値 ${e.lift}`}
                  onPointerLeave={handleLeave}
                />
                <line
                  x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                  stroke={active ? "#2563eb" : "#94a3b8"}
                  strokeOpacity={hovered ? (active ? 0.95 : 0.12) : 0.7}
                  // リフト値に応じて線を太くし、触れている点や線をさらに強調する。
                  strokeWidth={active ? 2 + (e.lift / maxLift) * 4 : 0.5 + (e.lift / maxLift) * 4}
                  className="pointer-events-none transition-[stroke,stroke-opacity,stroke-width] duration-100"
                />
              </g>
            );
          })}
        </g>

        {/* 点とラベルを描く。 */}
        <g>
          {nodes.map((n) => {
            const active = hoveredKeyword === n.keyword;
            const dimmed = hovered !== null && !connected?.has(n.keyword);
            return (
              <g
                key={n.keyword}
                transform={`translate(${n.x}, ${n.y})`}
                className={`${pinned && pinned.type === "node" && pinned.keyword !== n.keyword ? "cursor-default" : "cursor-pointer"} outline-0 focus:outline-2 focus:outline-blue-600`}
                onPointerEnter={(event) => {
                  if (pinned) return; // 固定中は、ほかの点に反応しない
                  setHovered({
                    type: "node",
                    keyword: n.keyword,
                    ...tooltipPosition(event),
                  });
                }}
                onClick={(event) => {
                  if (pinned?.type === "node" && pinned.keyword === n.keyword) {
                    // 固定している点をもう一度クリックしたら、解除する
                    setPinned(null);
                    setHovered({ type: "node", keyword: n.keyword, ...tooltipPosition(event) });
                  } else {
                    // それ以外は、クリックした点を固定する（ほかの点が固定中なら、切り替わる）
                    setPinned({ type: "node", keyword: n.keyword, ...tooltipPosition(event) });
                  }
                }}
                onFocus={(event) => {
                  // キーボードで移動したときだけ、その点を固定する
                  if (event.currentTarget.matches(":focus-visible")) {
                    setPinned({
                      type: "node",
                      keyword: n.keyword,
                      ...nodeTooltipPosition(event.currentTarget),
                    });
                  }
                }}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                role="button"
                aria-label={`${n.keyword}、${n.count}作品`}
                onPointerLeave={handleLeave}
              >
                {/* 触れやすいよう、見た目の円より少し大きな透明の当たり判定を置く。 */}
                <circle r={n.r + 8} fill="transparent" />
                <circle
                  r={active ? n.r + 5 : n.r}
                  fill={active ? "#1d4ed8" : "#3b82f6"}
                  fillOpacity={dimmed ? 0.2 : 0.95}
                  stroke={active ? "#1e3a8a" : "none"}
                  strokeWidth={active ? 2 : 0}
                  className="transition-[r,fill,fill-opacity] duration-100"
                />
                <text
                  y={n.r + 12}
                  textAnchor="middle"
                  fontSize={active ? 14 : 11}
                  fontWeight={active ? 700 : 400}
                  fill={dimmed ? "#94a3b8" : "#171717"}
                  stroke="#ffffff"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {n.keyword}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* 触れている点または線の情報を、読みやすい大きさで表示する。 */}
      {hovered && (() => {
        const node = hovered.type === "node" ? nodes.find((n) => n.keyword === hovered.keyword) : null;
        const edge = hovered.type === "edge" ? hovered.edge : null;
        return (
          <div
            className="pointer-events-none absolute z-10 min-w-52 rounded-md border border-gray-300 bg-white px-4 py-3 text-base shadow-lg"
            style={{ left: hovered.x, top: hovered.y }}
            aria-live="polite"
          >
            {node && <>
              <div className="font-semibold">{node.keyword}</div>
              <div className="mt-1">作品数：{node.count}</div>
            </>}
            {edge && <>
              <div className="font-semibold">{edge.source} × {edge.target}</div>
              <div className="mt-1">共起作品数：{edge.count}</div>
              <div>リフト値：{edge.lift}</div>
            </>}
          </div>
        );
      })()}
    </div>
  );
}
