import TrendExplorer from "@/components/TrendExplorer";
import { getTrendKeywords } from "@/lib/data";

// キーワードごとの推移ページ(ビルド時にデータを読み込んで静的に生成する)
export default async function TrendPage() {
  const trends = await getTrendKeywords();

  return (
    <main className="p-6">
        <h1 className="mb-2 text-xl font-bold">キーワード別の人気の推移</h1>
        <p>日間ポイント上位500作品のうち、そのキーワードが付いた作品数(最大5つまで重ねて表示できます)</p>
        <p>選べるのは、表示期間中に1回でも日別ページの上位20位に入ったキーワードです。</p>
        <TrendExplorer trends={trends} />
    </main>
  );
}
