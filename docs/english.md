# 最新構成の英語版

最新develop `f531e69`（PR #63まで）を基準に、同じ画面・部品を使う `/en/` を追加する。日本語URL、settingsの先頭写真、Aboutへ統合されたVision、トップのContact、Reportsの新旧順、地域別写真集を維持する。取り消された旧SVG地図、独立したVision/Contact、固定高Heroや削除済みCMS項目は復活させない。

## CMS入力の対応

5 APIを維持し、次の任意英語欄14項目をローカルスキーマに追加する。必須化・既存値変更は行わず、production snapshotは変更しない。本番CMSへの追加は未承認・未実施。

| API | 翻訳する入力 → 英語欄 | 型・件数 |
| --- | --- | --- |
| reports | title → titleEn、eyecatchAlt → eyecatchAltEn、eyecatchCaption → eyecatchCaptionEn | text、3項目 |
| reports | content → contentEn | richEditorV2、1項目（同じ編集オプション） |
| gallery | title → titleEn、photoAlt → photoAltEn、takenDate → takenDateEn | text、3項目 |
| locations | name → nameEn、country → countryEn | text、2項目 |
| categories | name → nameEn | text、1項目 |
| settings | visionTitle → visionTitleEn、visionBody → visionBodyEn、career → careerEn | textArea、3項目 |
| settingsのcontactLink | label → labelEn | text、1項目（各連絡先行に追加） |

記事・Galleryの画像と地域／カテゴリ参照、ID・日時、settings.heroImage・featuredPhotos・portrait、contactsのメールアドレス／URL・行順は日英で共有する。撮影時期は英語欄でも元の精度を保ち、写真順は共通の元データから求める。記事本文内の画像alt・キャプション・表・リンクもcontentEn内で確認する。

氏名・肩書き・人物写真のaltは最新developの指定どおり固定UIで管理する。英語altは「Portrait of RYOSUKE KONDO」。nameEn・roleEn・portraitAltEn・heroTitleEnなど、現在編集対象ではないCMS項目は追加しない。先頭写真は日本語版と同じ装飾画像としてaltを空に保つ。

## 表示と未翻訳

英語記事は、英語見出しとサニタイズ後に文字が残る本文がそろったものだけを一覧・トップ・前後記事リンクへ掲載する。未翻訳記事の英語URLは英語案内と日本語原文へのリンクを表示する。日本語本文を英語として表示しない。HTMLの許可要素・属性・URL検証は日英共通とし、サイト内の既存導線は英語URLへ向ける。

英語版トップの記事一覧は、英語altの有無にかかわらず翻訳済み記事を掲載する。記事写真は英語altがなければ省略し、Galleryと選択写真も英語altのあるものだけ表示する。写真の関連記事索引は表示用URLとは独立した元画像で判定し、翻訳済み記事へのリンクを維持する。英語地名・国名がそろわない参照は省略し、表示できる写真集がない個別URLにも英語案内と原文リンクを置く。任意の説明・時期・カテゴリは未訳なら省略する。

Aboutの略歴とVision見出し・本文は英語欄を使い、欠ける場合は英語の未翻訳案内を表示する。固定の氏名・肩書きと共有人物画像は維持する。連絡先は同じ検証済み宛先を使い、labelEn未入力時はメールをEmail、HTTPSリンクをWebsiteという汎用UIラベルで示す。日本語の表示名へ戻したり、アカウントを推測したりしない。連絡先が空なら英語の空状態を表示する。

Contactは `/en/#contact` で、独立した英語Contactページは作らない。旧Vision URLは日本語の既存リダイレクトに対応して `/en/vision/` から `/en/about/` へ転送する。フッターから同じページの日英を切り替え、Contactのフラグメントも維持する。地域クエリは表示ラベルが変わるため言語切替時に解除し、各言語内の絞り込み・ページ送りは既存動作を維持する。新しい順・古い順の操作も英語化する。

SITE_URL設定時に、対応する英語表示があるページだけ日英hreflangを出力する。Homeは固定UIと共有画像・連絡先で英語閲覧できるため対象とする。未翻訳記事・About・写真集と404には対応原稿がない状態でhreflangを出さない。lang、空状態、拡大操作、ページ番号、404も英語化する。

## 反映手順と残件

1. 上表の14項目の型・任意設定・既存データへの影響をレビューする。
2. 承認後に本番CMSへ項目を追加する。production snapshotの更新は反映確認後に行う。
3. 初回は公開済みの日本語をAzure Translatorで英訳し、未入力の英語欄へ保存する。その後は公開時に日本語が変更された項目だけ再翻訳し、対応する英語欄を上書きする。英文だけの編集では翻訳しない。校正完了チェック・翻訳候補欄は作らない。具体的な設定は以下を参照する。
4. 再ビルドし、日英・PC/SPと公開先での反映を確認する。

今回、CMS本番書込・正式原稿作成・デプロイは行わない。ブラウザー希望言語／アクセス元国によるCloudflare自動誘導は判断が未回答のため実装せず、手動切替だけを提供する。DNS・課金・本番ルールは変更しない。

## 検証

ロック済み依存でのインストール、60テスト、typecheck、lint、実CMSを読む50ページのビルドを確認した。独立headless Chromeの1440・390・320pxで日英16ルート、計48画面を確認し、Contactアンカーとメニューの閉じ方・言語切替・新旧順・写真集と拡大スワイプ・本人画像・lang・404・hreflangも検証した。原稿と画像はfixtureで確認し、実CMSの英語欄がない場合の案内はビルドテストでも確認している。


## Azure Translatorによる自動更新

入力は既存の日本語欄と英語欄だけを使用する。追加の管理用CMS項目は設けない。`POST /api/translate` はmicroCMSの署名付き更新通知を受信し、公開前後の日本語を項目ごとに比較する。タイトルだけの変更で本文は再翻訳しない。日本語を削除した項目は英語欄も空にし、翻訳APIは呼ばない。新規公開では、既に入力された英文は保持し、未入力の英語欄だけを翻訳する。

- 翻訳時点は日本語の公開・公開内容の更新後。下書き保存、公開終了、削除では実行せず、下書きをAzureへ送信・自動公開しない。公開中かつ下書き中の通知も処理しない。
- 英文だけの編集、画像・地域参照・連絡先の宛先だけの変更では翻訳しない。英語の保存による再通知も翻訳を起動しない。
- 連絡先は宛先と既存ラベルで対応を取り、並び替えだけで再翻訳しない。ラベル変更時には、その行のlabelEnだけを変更し、他の行・宛先・順番を維持する。
- 記事本文はHTMLとして翻訳する。既存の画像alt・リンクtitleは別途翻訳し、空のaltから説明は創作しない。要素構造と説明以外の属性が変化した応答は保存しない。公開時の既存HTMLサニタイズは維持する。
- 通知時と現在の原稿が異なる場合は、翻訳前に停止する。翻訳後にも再取得して編集の競合を確認し、変化していたら保存せず409を返す。重複通知も、保存後の版と異なれば翻訳しない。
- microCMSのPATCHには条件付き更新がないため、最終確認と保存の間の同時編集を完全には排除できない。初回一括処理中と自動翻訳の実行中は同じ原稿を同時編集しない。失敗時には既存英文を保持し、通知の応答・実行ログを確認して再実行する。後続の通知が必ず自動再試行されるとは扱わない。
- Azureのエラー・空の翻訳結果・上限を超えた要求では保存しない。HTMLを文字数で途中分割しない。既存の英文校正は、日本語が変更された項目に限り上書きされる。

### 有効化に必要な設定

Cloudflare Pages Functionsを使用する。静的な閲覧ページに翻訳APIキーを渡さず、`/api/translate`以外には受信処理を設けない。コードを配備しただけでは停止状態（503）で、`TRANSLATION_ENABLED=true`の明示設定が必要。

| 環境変数 | 用途 |
| --- | --- |
| MICROCMS_SERVICE_DOMAIN | 接続先のサービスID。本番はportfolio-kondo |
| MICROCMS_TRANSLATION_API_KEY | 対象5 APIのGET・PATCH権限を持つ専用キー。通常ビルド用の読み取りキーとは分離 |
| MICROCMS_TRANSLATION_WEBHOOK_SECRET | microCMSのカスタム通知に設定するシークレット |
| AZURE_TRANSLATOR_KEY | Azure TranslatorのAPIキー。無料枠を使う場合はF0リソースを選択 |
| AZURE_TRANSLATOR_REGION | Azureで発行されたリージョン。グローバルリソース以外では必須 |
| TRANSLATION_ENABLED | 有効化時だけtrue。初回の書き込みにも必要 |

秘密値は1Passwordから実行プロセス、またはCloudflareの暗号化シークレットへ設定し、リポジトリには保存しない。無料枠を超える有料プランへ自動移行する仕組みは実装しない。ただしコードからAzureの契約プランは確認できないため、F0であることは設定時に確認する。Functions自体もCloudflareの利用枠を消費する。

1. 本番の任意英語欄14項目が追加済みであること、専用キー・Webhook署名・Azure F0を確認する。
2. 初回は`pnpm cms:translate`で対象件数を確認する。このモードはCMSの公開データを読み取るだけで、Azureへの送信とCMS書き込みは行わない。
3. 対象を確認後、同じ環境で`pnpm cms:translate --apply`を実行する。未入力の英語欄だけを処理し、既存英文は保持する。中断時は再実行で残る未入力欄を処理する。
4. Pagesの実行環境に上表を設定し、microCMSの対象5 APIから公開・更新の署名付き通知を`https://<対象サイト>/api/translate`へ送る。プレビュー環境から本番CMSへの自動書き込みは有効にしない。
5. 英語欄の保存後にサイトを再ビルドする導線も確認する。サイトは静的生成のため、CMSへの保存だけでは閲覧ページへ反映されない。翻訳前後でビルドが重ならない運用を確認する。

現時点ではローカルコードとfixtureテストのみ。本番CMS項目追加・秘密値設定・Azure呼び出し・初回一括保存・Webhook登録・配備は未実施。実際の訳質や固有名詞の正しさは実サービスを使っていないため未検証。

参照: [microCMSのWebhook](https://document.microcms.io/manual/webhook-setting)、[コンテンツ編集API](https://document.microcms.io/content-api/patch-content)、[Azure REST翻訳](https://learn.microsoft.com/en-us/azure/ai-services/translator/text-translation/how-to/use-rest-api)、[Pages Functions](https://developers.cloudflare.com/pages/functions/)。

追加検証: 自動翻訳の20テストを含む全80テスト、型検査、lint、Functionsのコンパイルが成功した。公開CMSを読み取る50ページのビルドと、ローカルPages上の日英ページ・翻訳無効時の503応答を確認した。Azureへの送信・本番書き込みは行っていない。今回、表示部品は変更していないためPC/SPのスクリーンショット比較は再実施していない。

2026-12-31の読み取り専用確認では、初回処理の対象は204コンテンツ・243英語欄だった。原稿本文と秘密値は出力せず、翻訳・書き込みは実行していない。

## 記事のマイマップ

`reports.mapUrl`は日英共通のURLとして扱い、英語入力欄や翻訳対象は追加しません。日本語記事と翻訳済み英語記事に同じ地図を表示し、英語画面では見出しとiframeの読み上げ名を英語にします。未翻訳記事の案内画面では地図を省略します。地図内の地名はGoogle マイマップの登録内容を維持します。
