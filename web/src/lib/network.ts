// 共起ネットワークのデータを読み込んで、点の位置を計算する。
// ビルドのとき（サーバー側）にだけ実行される。ブラウザにはできあがった位置だけが届く。

import fs from "node:fs/promises";
import path from "node:path";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import type { CoOccurrenceData, NetworkEdge, NetworkNode } from "@/types/network";

// JSONの置き場所と、ファイル名の形
const DATA_DIR = path.join(process.cwd(), "src", "data");
const SUFFIX = "_cooccurrence.json";

// 日付として正しい形かの確認用（2026-11-26 のような形のみ許可）
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// 描画する領域の大きさ（SVGの座標系）。画面の幅に合わせて、拡大縮小される。
export const WIDTH = 800;
export const HEIGHT = 600;

// 点の中心を置ける範囲の余白。
// ラベル（キーワード名）は点の下に中央揃えで出るので、
// 長いキーワードが左右の端で切れないよう、左右の余白を広めにとっている。
const PADDING_X = 90;
const PADDING_Y = 40;

// 位置が決まった点・線の型（描画する部品が使う）
export type PositionedNode = NetworkNode & { x: number; y: number; r: number };
export type PositionedEdge = NetworkEdge & { x1: number; y1: number; x2: number; y2: number };

// 点の半径を決める。作品数の平方根に比例させる。
// 半径ではなく、面積が作品数に比例するようにして、大きいものが、目立ちすぎないようにしている。
function nodeRadius(count: number): number {
  return 6 + Math.sqrt(count) * 1.2;
}

// 値を min から max の範囲に収める
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// 共起のデータがある日付の一覧を、新しい順で返す。
// データがない（フォルダがない）ときはエラーにせず、空の配列を返す。
// こうしておくと共起のデータがない環境でも、ビルドが失敗しない。
export async function listNetworkDates(): Promise<string[]> {
  try {
    const files = await fs.readdir(DATA_DIR);
    return files
      .filter((f) => f.endsWith(SUFFIX))
      .map((f) => f.slice(0, -SUFFIX.length)) // ファイル名から、日付の部分だけを取り出す
      .sort()
      .reverse(); // 新しい日付が先頭になるように
  } catch {
    return [];
  }
}

// 1日分の共起ネットワークを読み込んで、点の位置を計算して返す
export async function getNetwork(date: string) {
  // 日付以外の文字列がファイルのパスに入り込まないようにする
  if (!DATE_RE.test(date)) throw new Error(`不正な日付です: ${date}`);

  // JSONを読み込む
  const raw = await fs.readFile(path.join(DATA_DIR, `${date}${SUFFIX}`), "utf-8");
  const data = JSON.parse(raw) as CoOccurrenceData;

  // d3-force に渡すための点と線のデータ。
  // d3-force は渡したデータに、位置の情報（x, y）を、書き込む。
  // 元のデータを書き換えないよう、コピーしてから渡している。
  type SimNode = NetworkNode & SimulationNodeDatum;
  const simNodes: SimNode[] = data.nodes.map((n) => ({ ...n }));
  const simLinks: SimulationLinkDatum<SimNode>[] = data.edges.map((e) => ({
    source: e.source,
    target: e.target,
  }));

  const simulation = forceSimulation<SimNode>(simNodes)
    // 線: つながっている点どうしを、引き寄せる
    .force(
      "link",
      forceLink<SimNode, SimulationLinkDatum<SimNode>>(simLinks)
        .id((d) => d.keyword)
        .distance(80)
        .strength(0.4),
    )
    // 反発: すべての点どうしを、互いに、遠ざける
    .force("charge", forceManyBody().strength(-250))
    // 中心に引く力: 外側の点が、領域の外へ飛び出しにくくなる。
    // 領域は横長なので、縦（y）のほうを、少し強めに引く
    .force("x", forceX(WIDTH / 2).strength(0.08))
    .force("y", forceY(HEIGHT / 2).strength(0.12))
    // 衝突: 点の円（とラベルの分の余裕）が重ならないようにする。
    // iterations を増やすと、混み合った所でも重なりが解消されやすい
    .force(
      "collide",
      forceCollide<SimNode>()
        .radius((d) => nodeRadius(d.count) + 16)
        .iterations(3),
    )
    .stop();

  // 300回、手動で計算を進める。
  // 1回ごとに、位置を余白の範囲に収める。こうすると端に押し込まれた点も、
  // 次の計算で、衝突の力が、重ならないように調整し直してくれる。
  for (let i = 0; i < 300; i++) {
    simulation.tick();
    for (const n of simNodes) {
      n.x = clamp(n.x ?? WIDTH / 2, PADDING_X, WIDTH - PADDING_X);
      n.y = clamp(n.y ?? HEIGHT / 2, PADDING_Y, HEIGHT - PADDING_Y);
    }
  }

  // 計算された位置を半径とあわせて、点のデータにする
  const nodes: PositionedNode[] = simNodes.map((n) => ({
    keyword: n.keyword,
    count: n.count,
    x: n.x ?? WIDTH / 2,
    y: n.y ?? HEIGHT / 2,
    r: nodeRadius(n.count),
  }));

  // キーワード名から点をすぐに探せるようにしておく
  const byKeyword = new Map(nodes.map((n) => [n.keyword, n]));

  // 線に両端の点の座標を付ける。
  // 両端の点が見つからない線は描けないので除く（flatMapで空の配列を返す）
  const edges: PositionedEdge[] = data.edges.flatMap((e) => {
    const a = byKeyword.get(e.source);
    const b = byKeyword.get(e.target);
    return a && b ? [{ ...e, x1: a.x, y1: a.y, x2: b.x, y2: b.y }] : [];
  });

  return { date, total: data.total_works, nodes, edges };
}