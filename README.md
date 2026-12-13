# ジャーナリスト向けポートフォリオ

記事、現地写真、取材姿勢、プロフィールを公開するWebサイト。
Astroの静的生成、microCMS、Cloudflare Pagesを採用する想定です。

トップ・Vision・Reports・Gallery・About・Contactと記事詳細を実装し、全5 APIへ接続しています。公開データをビルド時に取得し、未入力のプロフィール・連絡先・選択写真は省略または空状態にします。クライアント向け本番環境の設定は未実施です。

## 確定したページ構成

トップ `/`、Vision `/vision/`、Reports `/reports/`、Gallery `/gallery/`、About `/about/`、Contact `/contact/` の主要6ページと、記事詳細 `/reports/[id]/`、404で構成します。
Contactは登録済みのEmail・SNSリンクを掲載し、フォームは設けません。共通ナビは Vision / Reports / Gallery / About / Contact とし、PCフッターにもContactへのリンクを置きます。SPフッターはコピーライトのみとし、メニューはヘッダー内にまとめます。
GalleryとContactは `design.pen` とAstroに反映済みです。詳細は[ページ構成](docs/architecture.md#ページ構成)を参照してください。

## 設計と実装のデータ対応

CMS項目は [microCMS設計](docs/microcms.md)、各表示の取得元と移行方針は [表示データの契約](docs/data-contract.md) を正本とします。デザイン上の連載名・番号と、参照元のない写真から記事へのリンクは除去しました。未確認のカテゴリ・撮影時期は表示しません。

取得・型検証・参照解決・本文サニタイズは `src/lib/microcms.ts` に集約しています。旧固定データ・仮本文は削除しました。取得失敗時はビルドを停止し、空データで既存サイトを置き換えません。

## ローカル起動

Node.js 26.13.0、pnpm 11.6.0を使用します。miseを使う場合は `mise trust` と `mise install` で、このリポジトリの `mise.toml` を有効にします。miseを使わない場合も同じバージョンを用意してください。

```sh
pnpm install --frozen-lockfile
# 1Passwordで接続情報をプロセスへ注入してから実行
pnpm dev
```

表示先は `http://localhost:4321` です。画面表示・ビルドには `MICROCMS_SERVICE_DOMAIN` と `MICROCMS_API_KEY` が必要です。既存の1Password環境の `SERVICE_ID` と `CONTENTS_API_KEY` も使用できます。認証情報は1Passwordからプロセスへ注入し、リポジトリに環境ファイルを置きません。ブラウザからContent APIへは通信せず、キーも配信しません。

1Passwordのマウントを利用する場合は `node --env-file=<1Passwordのマウント先> node_modules/astro/bin/astro.mjs dev`、静的生成は末尾を `build` にして実行します。型検査・単体テストはキーなしで実行できます。

CMSのAPI定義は `cms/schemas/` で管理します。[ローカル変更・差分確認・本番反映の手順](cms/README.md) に従って更新します。

```sh
pnpm lint       # JS・TSのlintとJS・TS・JSON・CSS等の整形検査
pnpm format     # JS・TS・JSON・CSS等を整形
pnpm typecheck  # Astroを含む型検査
pnpm build      # 型検査後にdist/へ静的生成
pnpm preview    # 生成結果をローカル確認
```

OxlintでJS・TSを検査し、Oxfmtで整形します。Astroファイルは対象外とし、`astro check` で型検査します。`pnpm test` で全件取得・応答検証・本文の安全化・地域絞り込みを検査します。
Cloudflare Pagesはビルドコマンド `pnpm build`、出力先 `dist`、Node.js 26.13.0を設定する想定です。提案ページには `noindex` を付けています。本番サイト実装時にSEO設定を整えます。

## 提案環境へのデプロイ

公開先と更新方法は[開発確認用の公開環境](docs/proposals.md)を参照してください。比較ページと旧サンプル3案は削除し、採用案の画面のみを生成します。`pnpm deploy:proposals` で提案専用のPagesを更新します。

## ドキュメント

| ファイル | 内容 |
| --- | --- |
| [アーキテクチャ](docs/architecture.md) | 目的、構成、ページ、デザイン方針、未決事項 |
| [microCMS設計](docs/microcms.md) | 5 APIのフィールドと編集ルール |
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

`src/` に各ページ、ルートにAstro・TypeScript・miseの設定を配置しています。依存関係は `pnpm-lock.yaml` で固定します。
GitHub ActionsのCIは依存導入・lint・型検査・ビルドを行う構成です。CMSシークレット未設定時（forkからのPRを含む）は実データのビルドを省略し、lint・型検査・単体テストを実行します。実データのビルドは認証情報を注入した環境で検証します。Dependabotの自動マージは停止状態を維持しています。
