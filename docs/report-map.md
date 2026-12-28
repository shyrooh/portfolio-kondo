# Reportsの取材地概略図

Reports一覧の絞り込みより前に、全公開記事の取材地を表示する。絞り込みの選択とは独立した全体図とし、番号に対応する都市名・国名・記事リンクを図の下に置く。地図とリンクはJavaScriptなしでも表示する。

## データと欠損時の扱い

2026-12-24に既存1Passwordマウントをプロセスへ注入し、公開CMSのlocations全7件とreports全17件の参照を照合した。`reports.location`の解決済み都市IDだけを対応付けに使い、名前・国・記事名は取得したCMS値を表示する。本文・写真・記事タイトルから場所を推測しない。都市の代表点は取材地点、執筆地、撮影地点を意味しない。

座標は`src/lib/reportMap.ts`でCMS都市IDに対応付ける。CMSフィールドの増設・更新は行わない。新しい都市は通常どおりCMSから記事一覧・絞り込みへ反映されるが、座標を確認して対応表を更新するまでは地図へ追加しない。都市名の訂正だけでは対応を失わない。

記事のない都市は表示しない。参照なし・未解決参照・座標未確認でも記事を一覧から除外しない。一部の座標が未確認なら案内を表示し、表示可能な都市が0件なら地図全体を省略する。CMS取得失敗時のビルド停止は既存処理を維持する。

## 座標の出典

以下の公開資料を2026-12-24に確認した。緯度・経度はWGS84の都市代表点。地名の英訳は追加しない。

| CMS都市ID | CMS都市名 | 北緯 | 東経 | 出典 |
| --- | --- | --- | --- | --- |
| yhdsvauxv | ワルシャワ | 52.22977 | 21.01178 | [GeoNames 756135](https://www.geonames.org/756135/warsaw.html) |
| ofpdz-hv0 | ヤーヴォリウ | 49.93774 | 23.38355 | [GeoNames 688288](https://www.geonames.org/688288/yavoriv.html) |
| crsgn55a22 | リヴィウ | 49.83826 | 24.02324 | [GeoNames 702550](https://www.geonames.org/702550/lviv.html) |
| qy1ecaqhnc35 | ブチャ | 50.54741 | 30.20879 | [GeoNames 711350](https://www.geonames.org/711350/bucha.html) |
| 9h0csz9ddxc | イルピン | 50.516667 | 30.25 | [NGA由来の地名資料 / Geographic.org](https://geographic.org/geographic_names/name.php?c=ukraine&fid=6496&uni=9114929) |
| im798lcx09i | キーウ | 50.45466 | 30.52380 | [GeoNames 703448](https://www.geonames.org/703448/kyiv.html) |
| 0zxkd98qer5c | ハルキウ | 49.98177 | 36.25475 | [GeoNames 706483](https://www.geonames.org/706483/kharkiv.html) |

[GeoNames](https://www.geonames.org/about.html)の座標はCC BY 4.0。画面に帰属リンクを表示する。ヤーヴォリウはリヴィウ州の都市、ブチャはブチャ地区の都市を選び、同名の別集落を使わない。

## 図の作成

背景は[Natural Earth 1:110m Admin 0 Countries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson)の陸地形状を`src/data/reportMapLand.json`に抽出したもの。[パブリックドメイン](https://www.naturalearthdata.com/about/terms-of-use/)のデータを使用し、国別の塗り分け・国境線・戦況・移動経路は表示しない。SVGの範囲に重なるポリゴンを、東経14–40度・北緯44–56度の図へ投影し、座標を小数1桁に丸めている。

全体図は`x = (経度 - 14) × 30`、`y = (56 - 緯度) × 48`。キーウ周辺の拡大図は`x = (経度 - 30.12) × 800`、`y = (50.62 - 緯度) × 800`。どちらも北を上とし、距離の計測には使わない。番号は読みやすい位置へ引出線でずらし、点は座標どおりに置く。全体図のキーウ周辺の代表点はキーウで、3都市それぞれの点は拡大図に示す。

外部タイル・地図API・追加依存は使わない。PCは全体図と拡大図を横並び、SPは縦並びにする。SVGの説明と番号付き都市一覧を併用し、キーボードで記事へ移動できる。都市一覧・図は全件を示すため、下の絞り込みに伴って図だけ変わることはない。

## 英語版

`/en/reports/` は同じ確認済み座標と背景を共有する。都市名・国名はCMSの英語欄があるものだけを使い、未登録の訳は作らない。固定の案内・方位・図の説明を英語化し、都市から英語原稿のある記事へリンクする。翻訳済みの都市がない場合は英語の案内から下の記事一覧を読める。
