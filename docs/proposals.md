# 開発確認用の公開環境

## 構成

制作者のCloudflareアカウントに、開発確認用のPagesプロジェクト `portfolio-kondo-proposals` を作成しています。クライアントの本番環境とは別です。

| URL | 内容 |
| --- | --- |
| https://portfolio-kondo-proposals.pages.dev/ | 採用案の開発画面 |

採用案は案2の構図と案1の配色です。比較ページと旧サンプル3案は削除し、公開先でも404になることを確認済みです。現在は全5 APIに接続し、記事・写真・プロフィールをmicroCMSから取得します。連絡先など未提供の情報は表示しません。

## 更新して公開

Node.js 26.13.0、pnpm 11.6.0を使用します。

```sh
pnpm install --frozen-lockfile
pnpm exec wrangler whoami
pnpm lint
pnpm deploy:proposals
```

`whoami` で制作者のアカウントであることを確認します。未ログインなら `pnpm exec wrangler login` で認証します。認証情報はGitに保存しません。
`pnpm deploy:proposals` は型検査・ビルド後、`wrangler.jsonc` で指定したPagesプロジェクトの `main` 配信先を更新します。公開する変更は先にコミットしてください。

今回はDirect Upload方式を採用しています。pushだけでは自動デプロイしません。ローカルでビルドするため、Cloudflare側のNode.js設定には依存しません。
Direct Uploadのプロジェクトを後からGit連携方式へ変更することはできません。Git連携が必要になった場合は新規プロジェクトを作成します。[Cloudflare公式ドキュメント](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## 制作時の配置

- `src/pages/index.astro`: 採用案のトップ画面。
- `public/_headers`: 提案サイト全体への `X-Robots-Tag: noindex, nofollow` 指定。
- `wrangler.jsonc`: 提案専用プロジェクト名と出力先。

検索除外を指定していますが、認証による閲覧制限はありません。URLを知っている人は閲覧できます。非公開資料は掲載しません。

## 納品時

CMS接続済みの開発画面を確認した後、本番環境を設定します。クライアント所有のCloudflareには、[納品手順](handover.md)に従って本番用プロジェクトを別途作成します。
提案用の `wrangler.jsonc` をそのまま使うと制作者の公開先を更新するため、本番用設定とコマンドを分けます。提案用の検索除外設定も、本番公開前に見直します。

## クライアントと素材の出典

クライアントは [RYOSUKE KONDO](https://note.com/london_futa17) さん。ウクライナを定期的に訪れ、戦争と戦時下の暮らしをnoteで発信しています。
氏名の漢字表記や現在の拠点は推測で補わず、公開されている欧文名を使用しています。

| 記事 | 公開日 | デザイン資料の参照画像 |
| --- | --- | --- |
| [ウクライナルポ #16](https://note.com/london_futa17/n/n373b2d147e23) | 2026-06-11 | `public/images/kharkiv-afternoon.jpg` |
| [ウクライナルポ #15](https://note.com/london_futa17/n/ncc9e20ff8676) | 2026-06-11 | `public/images/saltivka.jpg` |
| [ウクライナルポ #14](https://note.com/london_futa17/n/n4ab31366e988) | 2026-05-29 | `public/images/kharkiv-night.jpg` |

ローカル画像は `design.pen` が参照しているため保持しています。公開noteの見出し画像を提案ラフに使用しています。noteは内容確認・素材参照のための資料で、サイトからの外部誘導先にはしません。本文の転載や写真の生成・加工は行っていません。レイアウト上のトリミングはあります。
記事はmicroCMSで管理し、ポートフォリオ内の `/reports/[id]/` に本文を静的生成する当初の設計を維持します。記事カードはサイト内の詳細画面へリンクし、公開済みの本文をmicroCMSから取得します。
旧固定データの `src/data/reports.ts` は削除済みです。取得処理は `src/lib/microcms.ts` に集約しています。
本番公開時には、写真の利用範囲、クレジット、提案コピーをご本人と確認します。

## 過去の画面実装（2026-12-01）

案2の構図と案1の配色を採用し、5ページと記事詳細・404をローカル実装しました。CMS未接続です。既存の記事情報3件で導線を確認し、記事本文は準備中表示としています。写真には出典記事の取材地とシリーズ名を添え、実際の撮影日として記事公開日を流用しません。Vision本文・3つの原則・実績ロゴ・肖像写真・連絡先・SNSは提供後に反映します。2026-12-01に開発確認環境へデプロイしました。

## 過去のデプロイ記録（CMS接続前）

- 公開URL: https://portfolio-kondo-proposals.pages.dev/
- 固定URL: https://74c79f4c.portfolio-kondo-proposals.pages.dev/
- ソースコミット: `42d3dd6`
- lint・地域絞り込みテスト・型検査・ビルド・9ページの内部リンク検査が成功。
- 公開先の主要6ページはHTTP 200、旧サンプル3案と比較ページはHTTP 404を確認。
- CMS接続とブラウザーでの実表示確認は未実施。

## 2026-12-10の画面更新

`design.pen`に沿って全10ページを更新した。Galleryは記事データから分離し、国・地域のセレクト、6枚単位のページ送り、トップの手動写真スライドを実装した。共通レイアウトにView Transitionを導入し、ページ間のスクロールバー幅によるヘッダー位置ずれを修正した。

ユーザーの依頼によりVision・記事詳細に仮原稿を表示し、ContactにはリンクなしのEmail・LinkedIn・X行を配置している。これは開発確認用の見本で、正式原稿・実在の連絡先の登録完了を意味しない。CMSは未接続、noindexは維持する。以前の記録にある準備中表示やシリーズ名表示は、今回の表示仕様に置き換える。


2026-12-13追記：上記は比較提案時の履歴です。現行デザインはGallery・Contactを含む主要6ページで、連載名・媒体ロゴ・肖像・Visionの3原則は含めません。現在の設計は `DESIGN.md` と `docs/data-contract.md` を参照してください。

## 2026-12-18の人物写真対応

- ソースコミット: `d8665d5`（`feature/about-portrait`）
- 公開URL: https://portfolio-kondo-proposals.pages.dev/about/
- 固定URL: https://6e71e80a.portfolio-kondo-proposals.pages.dev/about/
- profileの人物写真・代替テキストを取得する実装をデプロイしました。写真未登録のため写真部分は非表示です。写真登録・公開後は再ビルドと再デプロイが必要です。
- テスト19件・Lint・整形検査・型検査・公開CMS取得ビルドが成功。公開主要6ページのHTTP 200とAboutのHTMLが今回のビルドと一致することを確認しました。
- 写真入りのPC/SP表示とキャンバス反映は未確認・未実施です。

### 人物写真登録後の再配信

写真と代替テキストを公開CMSから取得し、再ビルド・再デプロイしました。固定URLは https://a8bdcfc5.portfolio-kondo-proposals.pages.dev/about/ です。公開URLのPC（1280px）・SP（390px）で実写真を目視し、自然比率の表示と横はみ出しがないことを確認しました。CMS公開だけで自動デプロイはされないため、差し替え後も再ビルド・再デプロイが必要です。
