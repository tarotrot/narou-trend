import fs from "node:fs/promises";
import path from "node:path";
import type {
  DailyKeywords,
  KeywordCount,
  KeywordCountWithChange,
  KeywordTrend
} from "@/types/keywords";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const SUFFIX = "_dailypoint.json";
const RANKING_KEY = "100"; // 日別ページ・ワードクラウドは上位100作品の集計を使う
const TREND_RANKING_KEY = "500"; // 推移グラフは上位500作品の集計を使う
const TOP_N = 20;
const DAILY_PAGES = 30; // 日別ページとして公開する日数（新しい順）
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// データがある全日付（新しい順）。月別・年別の集計に使う
export async function listAllDates(): Promise<string[]> {
  const files = await fs.readdir(DATA_DIR);
  return files
    .filter((f) => f.endsWith(SUFFIX))
    .map((f) => f.slice(0, -SUFFIX.length))
    .sort()
    .reverse();
}

// 日別ページとして公開する日付
export async function listDates(): Promise<string[]> {
  return (await listAllDates()).slice(0, DAILY_PAGES);
}

// limit を省略すると、これまでどおり TOP_N 件(ランキング用)を返す
async function readKeywordCounts(date: string, limit: number = TOP_N): Promise<KeywordCount[]> {
  const raw = await fs.readFile(path.join(DATA_DIR, `${date}${SUFFIX}`), "utf-8");
  const json = JSON.parse(raw) as DailyKeywords;
  return json.keyword_counts[RANKING_KEY].slice(0, limit);
}

const CLOUD_WORDS = 50; // ワードクラウドに出す語数

// ワードクラウド用。サーバー側で切り出した分だけを返す
export async function getWordCloud(date: string): Promise<KeywordCount[]> {
  return readKeywordCounts(date, CLOUD_WORDS);
}

export async function getTopKeywordsWithChange(
  date: string,
): Promise<KeywordCountWithChange[]> {
  if (!DATE_RE.test(date)) throw new Error(`不正な日付です: ${date}`);

  const [current, previous] = await Promise.all([
    readKeywordCounts(date),
    (async () => {
      // 指定日の前日の日付を作り、前日分の集計データを読み込む
      const previousDate = new Date(`${date}T00:00:00Z`);
      previousDate.setUTCDate(previousDate.getUTCDate() - 1);
      const key = previousDate.toISOString().slice(0, 10);

      // 前日データがない場合は、前日比を計算できないので null にする
      try {
        return await readKeywordCounts(key);
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") {
          return null;
        }
        throw error;
      }
    })(),
  ]);

  const previousCounts = new Map(
    (previous ?? []).map(({ keyword, count }) => [keyword, count]),
  );

  return current.map(({ keyword, count }) => {
    const previousCount = previousCounts.get(keyword);

    return {
      keyword,
      count,
      change: previousCount === undefined ? null : count - previousCount,
    };
  });
}

// 推移グラフで選べるキーワードと、その日別推移をまとめて返す(ビルド時に1回だけ実行)
// 対象: 表示期間中に1回でも上位20位(RANKING_KEY=100版)に入ったキーワード
// 値: TREND_RANKING_KEY(500版)の件数。合計が多い順に並べる
export async function getTrendKeywords(): Promise<KeywordTrend[]> {
  const dates = (await listDates()).reverse(); // 新しい順 → 古い順

  // 各日のJSONを1回ずつだけ読む
  const days = await Promise.all(
    dates.map(async (date) => {
      const raw = await fs.readFile(path.join(DATA_DIR, `${date}${SUFFIX}`), "utf-8");
      const json = JSON.parse(raw) as DailyKeywords;
      // 500版は「キーワード → 件数」の Map にして引きやすくする
      const trendCounts = new Map(
        (json.keyword_counts[TREND_RANKING_KEY] ?? []).map((k) => [k.keyword, k.count]),
      );
      return { date, json, trendCounts };
    }),
  );

  // 選べるキーワード: 期間中に1回でも日別ページの上位20位(100版)に入ったもの
  const targets = new Set<string>();
  for (const { json } of days) {
    for (const { keyword } of json.keyword_counts[RANKING_KEY].slice(0, TOP_N)) {
      targets.add(keyword);
    }
  }

  const total = (points: KeywordTrend["points"]) => points.reduce((sum, p) => sum + p.count, 0);

  return [...targets]
    .map((keyword) => ({
      keyword,
      // その日の500版に載っていなければ0(線を途切れさせない)
      points: days.map(({ date, trendCounts }) => ({
        date,
        count: trendCounts.get(keyword) ?? 0,
      })),
    }))
    .sort((a, b) => total(b.points) - total(a.points));
}
