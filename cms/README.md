# microCMSスキーマの管理

無料Hobbyプランの最大5 APIに合わせ、ローカル定義を5 APIに整理しています。ロゴ表示は現行仕様にないため、専用APIもprofile内への統合も行いません。PR #21をdevelopへマージ後、本番にgallery・profileを作成し、5 APIになりました。reportsの2項目追加とcategories.name必須化も管理画面から反映済みです。5 APIすべて本番とローカル定義の一致を確認しました。上限の根拠は [公式料金表](https://microcms.io/pricing)（2026-12-13確認）です。

フィールドの機械可読な正本は `schemas/*.json`、表示上の意味は [microCMS設計](../docs/microcms.md) と [表示データの契約](../docs/data-contract.md) で管理します。先にローカルを変更し、差分を確認してから本番へ反映します。CMSで変更しただけではローカルの正本は更新されません。

`production/` は2026-12-13にMCPで取得した本番スキーマの控えです。コンテンツや認証情報のバックアップではありません。新規APIの作成候補と本番反映済みの状態を混同しないでください。

## 確認コマンド

```sh
pnpm cms:diff     # 保存済み本番スキーマと比較。認証・通信は不要
pnpm test         # ローカル定義の参照と差分検出を検証
```

現在の本番との比較には、1Passwordの `portfolio-kondo` 環境から `SERVICE_ID` と `MANAGEMENT_API_KEY` を実行プロセスへ注入します。リポジトリに環境ファイルやキーは保存しません。1Password CLIが認証済みの場合は次を実行します。

```sh
op run --environment qjeud7vowk3pivejxoizseej6u -- pnpm cms:check
op run --environment qjeud7vowk3pivejxoizseej6u -- pnpm cms:snapshot
```

この環境ではCLI未認証のため、承認済みのリポジトリ外1Passwordマウントも利用できます。

```sh
node --env-file="$HOME/.codex/microcms-portfolio-kondo.env" scripts/cmsSchema.mjs --live
node --env-file="$HOME/.codex/microcms-portfolio-kondo.env" scripts/cmsSchema.mjs --snapshot
```

`cms:check` は本番を読み取るだけです。`cms:snapshot` も本番には書き込まず、取得がすべて成功した後にローカルの `production/` を更新します。終了コードは0が一致、1が差分あり、2が取得・定義検証エラーです。比較はフィールド定義・API名・形式・順番を対象とし、GETの空の既定値は省略と同等に扱います。コンテンツ、アクセス権限、Webhook、管理画面の全設定を同期するコマンドではありません。

## 本番への反映

1. `schemas/` を編集し、設計書も合わせます。テストと `cms:check` で変更を確認します。
2. 本番への具体的な変更内容の承認を得ます。フィールド削除・型変更・ID変更を行う場合は、別途コンテンツをバックアップし、データ移行を準備します。
3. 新規APIはJSONの `endpoint`・`name`・`type`・`apiFields`・`customFields` をMCPの `microcms_create_api` に渡して作成します。参照先を先に作成します。今回は `gallery` → `profile` の順です。追加課金は許可しません。上限で失敗した場合は停止します。
4. 既存APIのスキーマ変更は管理画面の「API設定 → APIスキーマ」で反映します。現在の公式MCP・公開マネジメントAPIには既存APIのスキーマ更新操作がありません。既存APIを削除して作り直す運用はしません。
5. `cms:snapshot` で再取得し、`cms:check` が0になることと、既存コンテンツの取得を確認します。その結果をGit差分で確認して保存します。

公式の[スキーマインポート](https://document.microcms.io/manual/export-and-import-api-schema)はAPI新規作成時の機能です。インポート用JSONは各定義の `apiFields` と `customFields` を使用し、API名・エンドポイント・形式は作成画面で別途指定します。既存APIの更新としてインポートできるとは扱いません。

## 今回の反映状況（2026-12-13）

| API | 変更 |
| --- | --- |
| reports | 本番反映済み・ローカルと一致。任意の `eyecatchAlt`・`eyecatchCaption` を追加 |
| categories | 本番反映済み・ローカルと一致。`name` は必須 |
| locations | 現状維持 |
| gallery | 本番作成済み・ローカルと一致。写真用リストAPI。`title`・`location`・`photo`・`photoAlt` は必須、`takenDate` は任意。現場メモの別枠は作らない |
| profile | 本番作成済み・ローカルと一致。Homeの見出し・紹介文、氏名・肩書き・略歴、Visionの見出し・本文、Contactの3連絡先、トップ掲載写真を管理するオブジェクトAPIを新設。各項目は任意 |

既存 `reports.content` はフィールドID・本文・エディタ設定を維持します。旧設計の `body` はCMS側では作らず、設計書を `content` にそろえました。画面実装で使う本文モデルへの接続は今後のCMS取得実装で行います。既存記事・写真の分類や撮影時期を推測して埋めません。

`reports.eyecatchAlt` は既存記事の保存を阻害しないよう任意で追加し、画像がある場合の必須チェックはCMS接続時の表示検証で扱います。新規Galleryでは `photoAlt` を必須にします。カテゴリ必須化の事前検証では公開3件に空の名前はありませんでした。管理APIでも全3件が公開済みで、下書き・公開終了レコードがないことを確認しました。

サイト本体のCMS接続・コンテンツ登録・デザインキャンバスの修正は、このスキーマ管理の変更には含みません。API数は3から5へ増え、無料Hobbyプランの上限内に収まります。

## 現行画面との照合（2026-12-13）

保存済み `design.pen` の全25画面（PC/SP、記事詳細、空状態、メニューを含む）と元コンポーネントを読み取り専用で確認しました。1,048ノード・211参照に参照先の欠落はありません。表示内容・構成はデザインを優先し、`DESIGN.md`・設計書・ローカルスキーマを修正しました。pen.dev MCPは利用上限のため利用できず、レンダリング・見た目の比較は未実施です。

| 表示場所 | 必要なCMS情報 | 現状 |
| --- | --- | --- |
| HomeのHero・Reports一覧・記事詳細 | reports、locations、categories | 記事写真・見出し・場所・公開日は固定データ。本文はサンプル。カテゴリ参照はCMS側に存在するが画面は未接続 |
| Gallery・Homeの写真スライド | gallery、profile.featuredPhotos、locations | Galleryの固定データは記事と分離済み。選択写真の順序も固定。CMS側のgallery・profileは作成済みで、コンテンツ登録・画面接続は未実施。Homeコピー用heroTitle・heroIntroductionも追加設計 |
| About | profile.name・role・career | デザインは氏名・肩書き・略歴のみ。portraitを除去し、careerはテキストエリアに変更。CMS未接続 |
| Vision | profileのVision項目 | デザインは見出し＋本文。旧設計の独立導入・原則・画像項目を除去し、visionTitleを追加。本文はテキストエリアで段落管理 |
| Contact | profile.contactEmail・linkedinUrl・xUrl | Email・LinkedIn・Xの見本行のみで、実値・リンクは未設定。未入力項目を隠す本番処理は未実装 |
| 掲載媒体・支援企業のロゴ | 不要 | 現行実装・採用仕様に表示欄なし。ローカルのロゴ用API案と古い設計書の表示予定を削除 |

API定義を反映するだけでは、画面の固定データや仮原稿は置き換わりません。ローカル定義と本番スキーマの一致確認、画面とCMSの接続確認は別の作業として扱います。

## 今回除外した旧設計項目

- reports.lead・externalUrl：独立したリード枠と外部記事導線がない。
- gallery.note：写真説明titleとは別のメモ枠がない。
- profile.portrait：Aboutに写真枠がない。
- profile.statement：Homeの見出しと紹介文をheroTitle・heroIntroductionへ分離し、表示箇所を明確化。
- profile.visionStatement・visionPrinciples・visionImage・visionImageAlt・visionImageCaption：Visionに独立導入・原則・画像枠がない。
- profile.contactNote：Contactは3連絡先のみ。

本番に存在するフィールドを削除したものではありません。これらは未反映のローカル案から除外しました。記事の既存contentとその設定・データは維持します。保存済みキャンバスのreports.bodyという古いcontextは、設計書でcontentとの対応を記録しただけで、キャンバスを直接書き換えてはいません。

本番反映後の検証：スキーマ比較は全5 APIで差分なし（終了コード0）、既存reportsは1件・categoriesは3件をHTTP 200で取得しました。コンテンツ本文・カテゴリ値の変更や新規コンテンツの登録は行っていません。

## 掲載画像からのレポート導線（2026-12-26）

Galleryとレポート本文・アイキャッチで同じCMS画像を使うと、ビルド時に掲載レポートへのリンクを算出します。APIスキーマや手動参照フィールドの追加は不要です。既存画像の別アップロード分については、[目視確認済み12写真・8記事の参照先統一候補](migrations/report-shared-images.json)を保存しています。これは初回の画像参照整理の確認用で、サイト表示の固定データや別アセット同士の自動関連付けには使いません。本番CMSへの画像参照変更は未実施です。

## Aboutの人物写真（追加実装）

`schemas/profile.json`に任意の画像`portrait`とテキスト`portraitAlt`を追加しました。写真登録時は代替テキストも入力します。2026-12-18に本番CMSへ2項目を追加し、`production/`を再取得して全5 APIの定義一致を確認しました。上記のportrait除外は当時の仕様であり、今回の依頼で人物写真を追加します。管理画面のprofileに人物写真と代替テキストを登録・公開し、再ビルド・デプロイするとAboutに反映されます。

## 2026-12-28: サイト設定とトップ画像

CMSで表示名を「サイト設定」、エンドポイントを`profile`から`settings`へ変更済みです。`schemas/settings.json`と`production/settings.json`は現行CMSと一致しています。追加は任意の画像フィールド`heroImage`（表示名「Home」）だけで、メディア一覧から既存画像を選びます。写真説明・取材地などの追加入力は求めません。

氏名・肩書き・人物写真の代替テキストはコードの固定値へ移し、CMSの`name`・`role`・`portraitAlt`は削除済みです。人物写真`portrait`や原稿・選択写真はCMS管理を維持します。本番スキーマを再取得し、全5 APIを照合しました。上記の`profile`と固定情報の入力に関する説明は過去の記録です。

## 2026-12-28: 連絡先の追加・削除・並び替え

settingsへ繰り返しフィールドcontactsを追加しました。カスタムフィールドcontactLinkは必須のlabel（表示名）とvalue（メールアドレスまたはURL）で構成します。本番CMSへの反映と既存3件の引き継ぎを完了し、全5 APIのスキーマ一致を確認しました。旧3項目はユーザー指定により削除し、コードの互換処理も撤去しました。編集手順は[Contactの編集](../docs/microcms.md#contactの編集2026-12-28)を参照してください。

## 2026-12-28: トップの見出し・紹介文を廃止

`settings.heroTitle`・`heroIntroduction`を本番のAPIスキーマから削除しました。削除前の公開原稿は [退避ファイル](migrations/removed-home-copy-2026-12-28.json) に保存し、サイトの取得処理・ローカル定義からも除去しています。Aboutで使う`visionTitle`・`visionBody`などは保持しています。MCPで再取得し、スキーマ変更は指定2項目の削除だけで、ほかの公開コンテンツも一致することを確認しました。

`production/settings.json`は本番から再取得しました。最新developの連絡先管理を取り込み、全5 APIのスキーマが一致することを確認します。
