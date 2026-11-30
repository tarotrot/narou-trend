import KeywordBarChart from "@/components/KeywordBarChart";
import KeywordCloud from "@/components/KeywordCloud";
import { getTopKeywordsWithChange, getWordCloud, listDates } from "@/lib/data";
import DateCalendar from "@/components/DateCalendar";

export default async function DailyView({ date }: { date: string }) {
  // 棒グラフ用・ワードクラウド用・日付一覧を、まとめて読み込む
  const [items, cloud, dates] = await Promise.all([
    getTopKeywordsWithChange(date),
    getWordCloud(date),
    listDates(),
  ]);

  return (
    <main className="p-6">
      <h1 className="mb-2 text-xl font-bold">なろうキーワードトレンド</h1>
      <p className="mb-4 text-sm">{date} のキーワード出現数（上位20）</p>
      <p className="mb-2 text-sm font-medium">グラフを表示したい日付を選択してください</p>
      <DateCalendar dates={dates} selectedDate={date} />
      <KeywordBarChart data={items} />

      <section className="mt-8">
        <h2 className="mb-2 text-base font-bold">ワードクラウド（上位約50語）</h2>
        <KeywordCloud words={cloud} />
      </section>
    </main>
  );
}
