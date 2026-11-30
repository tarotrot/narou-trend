// ワードクラウドを描く部品。キーワードを、作品数に応じた大きさの文字で並べる。
// "use client" を付けていないので、サーバー側(ビルド時)で描かれる。
// 受け取った words だけがページに載るので、渡す語数がそのまま公開される語数になる。

type Props = {
  words: { keyword: string; count: number }[]; // キーワードと、それが付いている作品数
};

// 文字の大きさの範囲(px)。いちばん少ない語が MIN_SIZE、いちばん多い語が MAX_SIZE になる。
const MIN_SIZE = 14;
const MAX_SIZE = 44;

export default function KeywordCloud({ words }: Props) {
  // 作品数の平方根を取る。
  // そのまま使うと、1位だけが極端に大きくなるので、差を少し縮めている。
  const roots = words.map((w) => Math.sqrt(w.count));
  const lo = Math.min(...roots); // 平方根のいちばん小さい値(最下位の語)
  const hi = Math.max(...roots); // 平方根のいちばん大きい値(1位の語)

  // 作品数から、文字の大きさ(px)を決める。
  // (値 - lo) / (hi - lo) で、最小を0、最大を1にそろえる(min-max の正規化)。
  // 差が小さいときでも、MIN_SIZE〜MAX_SIZE の幅いっぱいに広がるので、大きさの違いが必ず出る。
  // hi と lo が同じ(全部同じ作品数)ときは、0で割ってしまうので、真ん中の大きさ(0.5)にする。
  const size = (count: number) =>
    MIN_SIZE + (hi === lo ? 0.5 : (Math.sqrt(count) - lo) / (hi - lo)) * (MAX_SIZE - MIN_SIZE);

  // 上位語と下位語を交互に並べ、頻度順の語が固まらないようにする。
  const middle = Math.ceil(words.length / 2);
  const interleaved = words.slice(0, middle).flatMap((word, index) => {
    const lowerFrequencyWord = words[middle + index];
    return lowerFrequencyWord ? [word, lowerFrequencyWord] : [word];
  });

  // 出現数の相対的な順位に応じて色を分ける。
  const color = (count: number) => {
    const ratio = hi === lo ? 0.5 : (Math.sqrt(count) - lo) / (hi - lo);
    if (ratio >= 0.67) return "#1d4ed8"; // 上位: 青
    if (ratio >= 0.34) return "#0f766e"; // 中位: 青緑
    return "#64748b"; // 下位: グレー
  };

  return (
    // flex-wrap: 横に並べて、入りきらなければ次の行に折り返す。
    // items-baseline: 大きさの違う文字の、下の位置(ベースライン)をそろえる。
    // justify-center: 各行を中央に寄せる。gap-x/gap-y は、語どうしの間隔。
    <ul className="mx-auto flex max-w-2xl flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
      {interleaved.map((w) => (
        // title は、マウスを乗せたときに出る説明(作品数)。
        <li
          key={w.keyword}
          style={{ fontSize: size(w.count), color: color(w.count), fontWeight: 600 }}
          title={`${w.count}作品`}
        >
          {w.keyword}
        </li>
      ))}
    </ul>
  );
}
