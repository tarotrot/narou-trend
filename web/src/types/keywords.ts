// キーワード名と、そのキーワードが付いている作品数
export type KeywordCount = { keyword: string; count: number };

// 1日分のキーワード集計データ
export type DailyKeywords = {
  fetched_at: string; // データを取得した日時
  order: string; // ランキングの並び順
  allcount: number; // 集計対象の全作品数
  keyword_counts: Record<string, KeywordCount[]>; // 集計対象件数ごとのキーワード出現数
};

// 前日比を含む、画面表示用のキーワードデータ
export type KeywordCountWithChange = KeywordCount & {
  change: number | null; // 前日比の増減数。前日データがない場合は null
};
