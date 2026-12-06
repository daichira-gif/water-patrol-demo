# 升谷・ほ場見回りデモ

京都府京丹波町升谷周辺の実際の航空写真・地図・公開農地区画を使った、研修用のブラウザモックです。作付け・水管理記録・面積属性・上中下の地区区分は架空。実農場の実績ではありません。

## 起動

WSLのターミナルで実行します。

```bash
cd /home/daich/projects/water-patrol-demo
npm run dev
```

WindowsのEdge/Chromeで **http://localhost:5173/** を開きます。起動中のターミナルは閉じず、停止はCtrl+C。以前の画面が残る場合はブラウザでCtrl+Shift+Rを押してください。公開はせず、127.0.0.1だけで待受します。

ビルド版は `npm run preview -- --port 4173 --strictPort` → http://localhost:4173/ 。ポートが違うと保存領域も別です。`file://`での起動は非対応です。

## 使い方

1. 「見回り・模擬LINE」に、その日に確認するほ場と操作ボタン、色付きの実区画が表示されます。
2. 現地確認を模して「まだ水あり・入水しない」「入水開始」「入水完了」を記録します。
3. 地図上のほ場またはほ場番号を押すと、次回日や履歴の詳細を表示します。
4. 「ほ場管理」の区分を押すと、必要な行動と対象区画を確認できます。
5. 「作業の記録」は日本語の状況・作業履歴。「AIで連絡文を作る」は一覧を確認して相談文をコピーし、人がAIへ貼り付けます。
6. 時計・リセット・JSON保存/復元・過去の模擬通知は右上の「講師用設定」にまとめています。

## 実際の地図と教材の区別

地図中心は、京都府の公的資料に掲載された升谷停留所周辺（緯度35.25275802、経度135.4223961）を採用し、地理院地図の「升谷」表示と照合しました。前版の未検証座標から更新しています。

農林水産省2026年公開の京都府筆ポリゴンから、京丹波町の升谷周辺30区画を抽出しました。区画を同梱しています。地図・航空写真タイルはリポジトリに含めていません。取得後の地図表示に外部通信は不要です。同梱範囲を外れると背景は表示されません。航空写真の撮影時期は場所により異なります。

**登記地番は取得資料に含まれないため未確認です。** F001等は教材のほ場番号であり、地番ではありません。実地番を作って表示することはしていません。区画は登記上の境界や所有権を示すものではなく、農場の管理区画との対応も未確認です。

出典・取得日時・抽出条件・座標系・旧記録の移行は [改訂記録](docs/UI_REVISION_V002.md)、元属性は `public/geography/parcels.geojson`、出典記録は `public/geography/provenance.json` に保存しています。

- [京都府の位置資料](https://www.pref.kyoto.jp/kotsu/documents/morinokyoto1.pdf)
- [農林水産省の筆ポリゴン](https://www.maff.go.jp/j/tokei/census/shuraku_data/2025/mb/index.html)
- [国土地理院](https://maps.gsi.go.jp/)

## 環境と検証

Node.js 22.18.0、npm 10.9.3、Git 2.34.1。依存関係はpackage-lock.jsonで固定。Leaflet等はローカル同梱。Git初期化・公開・デプロイは行っていません。

```bash
bash scripts/verify.sh
```

npm ci → ドメインテスト → ビルド → Chromiumのブラウザテストを実行。ログは `evidence/verification.log`、新画面画像は `evidence/v2/`、HTMLレポートは `playwright-report/index.html` です。

Chromiumは `.cache/ms-playwright`、不足していたライブラリは `.cache/browser-libs` にユーザーの範囲で配置済み。日本語画面テストでは、このPCの既存Windowsフォントを読み取り参照します。sudoやシステム変更は不要です。

新しい環境へ持ち出す場合は `npm ci` と `PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npx playwright install chromium` が必要です。Ubuntu 22.04でブラウザライブラリが不足した場合は `.cache/browser-debs` で `apt download libnspr4 libnss3 libasound2` し、`dpkg-deb -x`で `.cache/browser-libs` に展開します。

地理資料の再取得は `bash scripts/prepare-geography.sh`。初回は京都府データ約140MBを取得します。新しく取得した環境で背景タイルだけを準備するには `python3 scripts/download-geography.py tiles` を実行します。地理院タイルの利用条件は利用者自身で確認してください。取得失敗を架空図形で埋める処理はありません。

実GAS・LINE・アグリノート・AI API、自動学習・栽培判断、GPS、別端末同期、公開・デプロイは実装対象外です。実AIの応答は講師が別途確認します。

[デモ手順](docs/DEMO_SCRIPT.md) / [V002の変更・地理資料](docs/UI_REVISION_V002.md) / [初版の検証記録](docs/REVIEW.md)

## ライセンスと第三者資料

アプリのソースコードはApache License 2.0です。農林水産省の筆ポリゴン等の第三者資料にはそれぞれの利用条件が適用されます。出典と加工内容は `public/geography/provenance.json` および改訂記録を参照してください。地理院タイルと検証画像はリポジトリに含めません。
