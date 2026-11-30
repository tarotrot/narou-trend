# なろうキーワードトレンド

小説家になろうのランキングに付けられているキーワードの傾向を、グラフで可視化する個人制作のWebアプリです。

- 公開サイト: https://tarotrot.github.io/narou-trend/
- このサイトについて: https://tarotrot.github.io/narou-trend/about

## 概要

「なろう小説API」から、日間ポイント順の上位500件の作品を毎日取得し、作品に付いているキーワードの出現数やキーワード同士の組み合わせ（共起）を集計して、グラフとして表示します。

## 主な機能

- **日別ランキング**: 日ごとのキーワードの出現数を棒グラフで表示（前日比つき、カレンダーで日付を選択）
- **ワードクラウド**: トップページでキーワードの勢いをひと目で確認
- **キーワード別の推移**: 選んだキーワードの人気の日別推移を折れ線グラフで表示
- **共起ネットワーク**: 一緒に使われやすいキーワードを、ネットワーク図で表示（ホバー・クリック・キーボード操作に対応）

## しくみ

```
GitHub Actions（毎日）
  1. fetch_ranking.py       なろう小説APIから日間ポイント上位500件の作品情報を取得（1日1回）
  2. aggregate_keywords.py  キーワードごとの出現数を集計（上位100件・500件の2種類）
  3. co_occurrence.py       キーワードの共起（ペアの数え上げとリフト値）を集計
  4. 非公開のデータ用リポジトリに取得データと集計結果を保存
  5. Next.js でサイトをビルド（集計結果のうち、表示する分だけをページに埋め込む）
  6. gh-pages ブランチに公開 → GitHub Pages
```

- 取得データ（作品名やNコードなど）と集計結果のJSONは非公開のリポジトリに保存していて、このリポジトリには含まれていません
- 公開サイトには、集計結果の一部（グラフに表示する分）だけがビルド時にHTMLへ埋め込まれます。JSONファイルとしては配布していません
- サーバーは使わず、静的なファイルだけで公開しています

## 使っている技術

- バッチ処理: Python 3.13、requests
- フロントエンド: Next.js（App Router、TypeScript、静的エクスポート）、Tailwind CSS、Recharts、D3（d3-force、共起ネットワークの配置）
- 自動化・公開: GitHub Actions、GitHub Pages

## ディレクトリ構成

```
src/                         バッチ処理（取得と集計）
web/                         Webアプリ（Next.js）
  scripts/sync-data.mjs      ビルド前に集計結果をコピーする
data/                        取得データ・集計結果（このリポジトリには含まれません）
  raw/                       取得した生データ
  aggregated/dailypoint/     キーワードの出現数の集計
  aggregated/co_occurrence/  キーワードの共起の集計
requirements.txt             Pythonの依存パッケージ
```

## ローカルでの実行

```bash
# バッチ処理（data/raw と data/aggregated にデータができます）
pip install -r requirements.txt
python src/fetch_ranking.py
python src/aggregate_keywords.py
python src/co_occurrence.py

# Webアプリ
cd web
npm install
npm run dev
```

## なろうデベロッパーの利用ガイドラインについて

[なろうデベロッパーの利用ガイドライン](https://dev.syosetu.com/site/guideline/)と、その補足のお知らせ（2026年10月14日）を確認し、これに沿うように作っています。

- 非商用で、広告やアフィリエイトは掲載しません
- データの取得はAPIのみを使い、1日1回に抑えています。User-Agentで、アプリの名前を名乗っています
- 取得したデータをデータベースやデータセットとして公開・再配布しません。公開するのは集計結果の一部のみです
- 取得したデータをAIの学習に使いません。共起の集計もキーワードのペアの数え上げとリフト値の計算のみで機械学習は使っていません

このサイトは、小説家になろうおよび株式会社ヒナプロジェクトとは関係のない、個人が運営する非公式のサイトです。