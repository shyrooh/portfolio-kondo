# 英語版の運用（Issue #42）

日本語は既存URL、英語は `/en/` 配下で提供する。既存の5 APIと同じコンテンツIDを使い、英語原稿は同じレコードの任意項目 `*En` に登録する。外部翻訳サービス・翻訳APIは使わない。正式な英語原稿や地名訳をコードから生成しない。

## 入力項目の対応

次の17項目を追加する。型は元の項目と同じで、すべて任意。英語欄がない本番CMSも読み取れる。日本語項目の型・必須条件・値・並び順と既存レコードは変更しない。

| API | 既存入力 → 英語入力 | 型 |
| --- | --- | --- |
| reports | title → titleEn | text |
| reports | content → contentEn | richEditorV2（元と同じ編集オプション） |
| reports | eyecatchAlt → eyecatchAltEn、eyecatchCaption → eyecatchCaptionEn | text |
| gallery | title → titleEn、photoAlt → photoAltEn、takenDate → takenDateEn | text |
| profile | name → nameEn、role → roleEn | text |
| profile | heroTitle → heroTitleEn、heroIntroduction → heroIntroductionEn、visionTitle → visionTitleEn、visionBody → visionBodyEn、career → careerEn | textArea |
| locations | name → nameEn、country → countryEn | text |
| categories | name → nameEn | text |

次の入力は日英共通である。

| API | 共通項目と扱い |
| --- | --- |
| reports | eyecatch（画像）、location（複数参照）、category（参照）、id・publishedAt等の標準メタ情報 |
| gallery | photo（画像）、location（複数参照）、id等の標準メタ情報 |
| profile | featuredPhotos（複数参照と選択順）、contactEmail・linkedinUrl・xUrl（同じ公開連絡先） |
| locations / categories | id等の標準メタ情報 |

画像そのものは共通でも、記事本文内の画像alt・キャプション・リンクラベル・表・引用・リンク先は `contentEn` 内で確認する。確認済み英語画像説明を使う。撮影時期の `takenDateEn` は元の年月・季節などの精度を保ち、日付を補わない。カテゴリと国・都市の英語表記も編集者が登録する。

## 公開と未翻訳

英語欄は公開レコードの値を取得し、同じHTMLサニタイズを適用する。英語見出しと、サニタイズ後に文字の残る英語本文がそろった記事だけを英語一覧・トップ・前後記事リンクへ掲載する。未翻訳記事の `/en/reports/[id]/` は英語の未翻訳案内と日本語原文へのリンクを表示し、日本語本文を英語として表示しない。見出しだけの入力では本文を公開しない。

記事写真は英語altがなければ英語画面で省略する。Galleryとトップ選択写真は英語altのある写真だけを表示する。任意の説明・撮影時期・カテゴリは英語値がなければ省略する。国・都市は両方の英語値がある参照だけを英語メタ情報・絞り込み候補へ使う。日本語への暗黙の代替表示はしない。GalleryやReportsが空なら、英語の案内と日本語ページへのリンクを表示する。

Homeの見出し・紹介文、Visionの見出し・本文、Aboutの氏名・肩書き・略歴が一部欠ける場合は、登録済みの英語値と未翻訳案内を表示する。Contactは確認済み共通連絡先を使い、空なら英語の空状態を表示する。サイト名の固定代替値は既存の `RYOSUKE KONDO` を維持する。

固定UI、ariaラベル、件数、ページ番号、404を英語化する。日時は共通の公開日時をAsia/Tokyoで表示し、英語は日・月・年の順にする。日英切替は全ページのフッターにあり、同じ記事IDを維持する。地域フィルターのURL状態は各言語内で維持するが、国・都市のクエリ値は翻訳されたラベルなので、言語切替時は絞り込み・ページ番号を解除する。英語本文のサイト内相対リンクは既存の主要ページを `/en/` へ向け、外部URLは維持する。

`SITE_URL` が設定され、対応する英語原稿があるページだけ日英のhreflangを出力する。未翻訳案内と404には出力しない。既存の開発サイト向けnoindex設定は変更しない。

## 移行手順と承認境界

1. ローカルの `cms/schemas/*.json` と差分をレビューする。追加は上表の17項目だけで、削除・必須化・既存値更新はない。
2. 本番CMSへの追加を承認後、既存5 APIへ任意項目を追加する。既存 `cms/production/` は承認前に書き換えない。
3. 原稿の確認担当を決め、英語欄へ確認済みの訳を入力する。記事本文内の説明やリンク先も日英で照合する。公開前に確認担当が意味・固有名詞・altを確認し、確認できた内容だけ公開する。
4. CMSの公開内容を再取得してビルドし、日英のPC/SP・未翻訳ページ・参照先を確認する。通常の承認手順でデプロイし、公開URLで反映を確認する。
5. 日本語原稿を更新したら、対応する英語原稿を確認して更新する。内容が古く公開できない場合は該当英語欄を空にして未翻訳状態へ戻す。自動的な改訳や同期は行わない。

今回、本番CMSの項目追加・英語原稿登録・デプロイは未実施。項目追加後も英語原稿がない記事は未翻訳のままとなる。

## Cloudflare Pages

現行のDirect Uploadによる静的配信を維持する。Astroのビルド完了時に英語404の生成HTMLを `dist/en/404.html` へコピーし、Pagesの階層別404配信を使う。実装根拠は [Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/) と [Astro integrations](https://docs.astro.build/en/reference/integrations-reference/#astrobuilddone)。

自動言語誘導の条件はユーザー回答待ちで、今回は未実装。`_redirects` は言語・国別条件に対応しないため、条件が決まったらDirect Upload対応のPages advanced mode `_worker.js` が候補となる。根拠は [Redirects](https://developers.cloudflare.com/pages/configuration/redirects/) と [Advanced mode](https://developers.cloudflare.com/pages/functions/advanced-mode/)。明示の `/en/` と日本語URL、手動選択を優先する設計が必要であり、恒久リダイレクトや共有キャッシュへの言語判定混入を避ける。DNS・本番ルールは変更しない。

## 他の変更との統合

PR #44（Home）、#45（ContactとBaseLayout）、#46（写真）、#47（Reportsの地図）、#48（フィルターとGallery）、#49（アルバム）は未統合。英語版は日本語のページと部品を再利用しているため、各変更の取り込み時に新しい文言・CMS項目・リンクにも英語の対応を追加する。BaseLayoutの言語切替は共通フッターに独立追加しており、Contact CTAは変更しない。各ページを英語用に複製してレイアウト差分を持つことは避ける。

## 表示検証（2026-12-24）

独立した一時プロファイルのheadless Chromeで、翻訳済みfixtureと未翻訳fixtureを使い、1440・390・320pxの各幅で日英17ルート、合計51画面を確認した。日英切替、モバイルメニュー、主要リンク、長い英語、未翻訳案内、filter・ページ送りのURL状態、Contact、404、lang・hreflangを検証した。長いHome原稿で固定高さを超える問題を修正し、横方向とHeroの高さのはみ出しがないことを再確認した。

スクリーンショットでHome・記事詳細・未翻訳案内・Gallery・Contactを確認した。写真はテスト画像であり、本番原稿・CMSは変更していない。404は生成した言語別HTMLをローカル配信して確認したもので、Cloudflare本番での配信と自動言語誘導は未検証である。
