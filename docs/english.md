# 最新構成の英語版

最新develop `fcb4329`（PR #61まで）を基準に、同じ画面・部品を使う `/en/` を追加する。日本語URL、settingsの先頭写真、Aboutへ統合されたVision、トップのContact、Reportsの新旧順、地域別写真集を維持する。取り消された地図、独立したVision/Contact、固定高Heroや削除済みCMS項目は復活させない。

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
3. 確認担当が正式英語原稿・地名・本文内の画像説明・連絡先名を確認して登録・公開する。日本語原稿の更新時も英語を確認し、掲載できない古い訳は空に戻す。
4. 再ビルドし、日英・PC/SPと公開先での反映を確認する。

今回、CMS本番書込・正式原稿作成・デプロイは行わない。ブラウザー希望言語／アクセス元国によるCloudflare自動誘導は判断が未回答のため実装せず、手動切替だけを提供する。DNS・課金・本番ルールは変更しない。

## 検証

ロック済み依存でのインストール、60テスト、typecheck、lint、実CMSを読む50ページのビルドを確認した。独立headless Chromeの1440・390・320pxで日英16ルート、計48画面を確認し、Contactアンカーとメニューの閉じ方・言語切替・新旧順・写真集と拡大スワイプ・本人画像・lang・404・hreflangも検証した。原稿と画像はfixtureで確認し、実CMSの英語欄がない場合の案内はビルドテストでも確認している。
