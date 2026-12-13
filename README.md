# ジャーナリスト向けポートフォリオ

記事、現地写真、取材姿勢、プロフィールを公開するWebサイト。
Astroの静的生成、microCMS、Cloudflare Pagesを採用する想定です。

Astroのローカル開発環境と静的ビルドを用意しています。案2の構図と案1の配色を採用し、トップ・Vision・Reports・Field Notes・Aboutと記事詳細の画面を実装しています。microCMS接続・クライアント向け本番環境の設定は未実施です。Vision本文・記事本文・連絡先・掲載実績などの未提供情報は、準備中表示または非表示にしています。

## 確定したページ構成

トップ `/`、Vision `/vision/`、Reports `/reports/`、Gallery `/gallery/`、About `/about/`、Contact `/contact/` の主要6ページと、記事詳細 `/reports/[id]/`、404で構成します。
Contactは依頼・相談の案内、Email、SNSリンクを掲載し、フォームは設けません。共通ナビは Vision / Reports / Gallery / About / Contact とし、PCフッターにもContactへのリンクを置きます。SPフッターはコピーライトのみとし、メニューはヘッダー内にまとめます。
Galleryへの表示名変更とContactの独立は `design.pen` に反映済みで、Astro側は未実装です。詳細は[ページ構成](docs/architecture.md#ページ構成)を参照してください。

## 設計と実装のデータ対応

CMS項目は [microCMS設計](docs/microcms.md)、各表示の取得元と移行方針は [表示データの契約](docs/data-contract.md) を正本とします。デザイン上の連載名・番号と、参照元のない写真から記事へのリンクは除去しました。未確認のカテゴリ・撮影時期は表示しません。

`src/data/reports.ts` と既存Astro画面は移行前の固定データ実装です。`series` などはCMS項目ではありません。今回の整合整理は設計書とキャンバスの反映であり、固定データの移行・Galleryデータの分離・CMS登録／取得処理の実装は未完了です。

## ローカル起動

Node.js 26.13.0、pnpm 11.6.0を使用します。miseを使う場合は `mise trust` と `mise install` で、このリポジトリの `mise.toml` を有効にします。miseを使わない場合も同じバージョンを用意してください。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

表示先は `http://localhost:4321` です。CMSの認証情報がなくても起動できます。
認証情報は1Passwordで管理し、リポジトリに環境ファイルを置きません。現時点でサイトからCMS通信は発生しません。

CMSのAPI定義は `cms/schemas/` で管理します。[ローカル変更・差分確認・本番反映の手順](cms/README.md) に従って更新します。

```sh
pnpm lint       # JS・TSのlintとJS・TS・JSON・CSS等の整形検査
pnpm format     # JS・TS・JSON・CSS等を整形
pnpm typecheck  # Astroを含む型検査
pnpm build      # 型検査後にdist/へ静的生成
pnpm preview    # 生成結果をローカル確認
```

OxlintでJS・TSを検査し、Oxfmtで整形します。Astroファイルは対象外とし、`astro check` で型検査します。`pnpm test` で地域絞り込みの動作を検査します。
Cloudflare Pagesはビルドコマンド `pnpm build`、出力先 `dist`、Node.js 26.13.0を設定する想定です。提案ページには `noindex` を付けています。本番サイト実装時にSEO設定を整えます。

## 提案環境へのデプロイ

公開先と更新方法は[開発確認用の公開環境](docs/proposals.md)を参照してください。比較ページと旧サンプル3案は削除し、採用案の画面のみを生成します。`pnpm deploy:proposals` で提案専用のPagesを更新します。

## ドキュメント

| ファイル | 内容 |
| --- | --- |
| [アーキテクチャ](docs/architecture.md) | 目的、構成、ページ、デザイン方針、未決事項 |
| [microCMS設計](docs/microcms.md) | 6 APIのフィールドと編集ルール |
| [表示データの契約](docs/data-contract.md) | 画面の取得元、未入力時の表示、旧固定データからの移行対応 |
| [運用・公開準備](docs/operations.md) | ビルド、Webhook、環境変数、公開前の確認 |
| [納品・本番公開手順](docs/handover.md) | 制作者環境からクライアント環境への公開・引き継ぎ |
| [作業一覧](tasks/todo.md) | 現在の作業と実装前に決めること |
| [教訓](tasks/lessons.md) | 作業の修正と再発防止策 |

## リポジトリ構成

- `docs/`: プロジェクトの設計・運用資料
- `tasks/`: 作業記録
- `.github/`: Issue・PRテンプレート、リポジトリ運用設定
- `.oxlintrc.json`: Oxlintの検査設定
- `.oxfmtrc.json`: Oxfmtの整形設定

`src/` に起動確認ページ、ルートにAstro・TypeScript・miseの設定を配置しています。依存関係は `pnpm-lock.yaml` で固定します。
GitHub ActionsのCIは依存導入・lint・型検査・ビルドを行う構成です。実際のActions実行はpush後に確認します。Dependabotの自動マージは停止状態を維持しています。
