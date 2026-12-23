# ソルデン

初回は5タブのウェルネス画面に仮データを表示します。マイページから Soulden に接続すると歩数を推定し、日別の歩数をブラウザに保存します。推定値とサンプルは別々に表示します。ポイント交換はデモ専用です。

歩数は50 ms窓の最大値と最小値の差が70 ADC以上になると1歩と推定します。35 ADC以下の窓が2回続くと次の検出を許可し、250 ms未満の再検出は除外します。初期値は未校正です。装着時の振動でも加算されるため、静止時と既知の歩数で確認してください。画面を開いた状態で使用します。片足のイベントを自動で2倍にはしません。

マイページの「目標・歩幅・検出設定」で感度と歩幅を変更できます。距離は歩数 × 現在の歩幅（初期値60 cm）で履歴とCSVも再計算します。検出設定は次回接続時に適用します。研究用の手押し試験は「計測ラボ」から開きます。

## GitHub Pages

1. このフォルダをリポジトリのルートとし、隠しファイルの .github/workflows/pages.yml と .gitignore を含めて main にプッシュします。
2. GitHubの Settings → Pages → Build and deployment → Source で GitHub Actions を選びます。
3. Actions → Publish Soulden → Run workflow で main を指定します。以後は main へのプッシュ時に更新されます。

公開URLはデプロイ結果に表示されます。[GitHub Pages の設定ガイド](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

配信対象はビルド後の dist と LICENSEだけです。公開リポジトリでは配信対象外でもコミットした資料を閲覧できるため、コミット前に対象ファイルを確認してください。

## ローカル起動

Node.js 24 を使用します。初回は npm ci で依存関係をインストールしてください。

    npm run dev
    npm run check
    npm run build
    npm run preview

開発時は dev が表示する localhost のURLを開きます。iPhone では GitHub Pages の HTTPS URL を Bluefy で開きます。index.html の直接起動には対応していません。

## コード構成

- index.html と src/wellness/ が一般利用版です。main.ts でデータ供給元を選び、views.ts と charts.ts で表示します。prototype/ は独立した試作版で配信対象外です。
- 実機の仕様が決まったら activity.ts の ActivitySource を実装し、main.ts で登録します。subscribe は最新の Activity を通知し、購読解除関数を返します。未取得の項目は省略し、仮データを補完に使いません。demo.ts と walking.ts が実装例です。
- steps.ts は振幅と経過時間だけで判定します。受信形式の変換と日ごとの集計は walking.ts が担当します。テストは Node.js 24 で node --test tests/steps.test.mjs を実行します。
- lab.html、src/style.css、src/main.ts が手押し計測ラボです。
- src/device.ts は Bluetooth 通信、src/session.ts は押下解析、src/wave.ts は描画、src/csv.ts は保存を担当します。
- src/samples.ts はサンプル画面専用です。
- npm run format で Prettier による整形を実行します。

## 計測ラボの実機試験

ESP32 側は BLEDevice::init("Soulden"); に設定します。旧名 Solden は検索対象外です。サービスと通知の UUID は変更ありません。

1. ESP32を起動し、nRF Connectなど他の接続を解除する。機器を接続 → 機器を選択 → Soulden の順に進む。
2. 条件「静止」で記録を開始。無荷重のまま40通知を待つ。30秒間の誤検出数を記録し停止する。
3. 目視回数を入力し、CSVを保存。ダウンロード先や「ファイル」で開き、件数、最終行の回数、試行条件を確認する。ページを閉じると記録は消える。
4. 「次の計測へ」から手押し10回を試す。押下で最小値が下がるか確認する。逆極性では検出結果を採用しない。初期の検出設定は未校正。静止幅は無荷重時の変動を踏まえて調整する。
5. 記録途中の切断時にCSVのend_statusがinterruptedになること、再接続後に前の記録が混入しないことを確認する。

接続後、記録開始までの通知は保存しない。手押し試験では押下回数だけを数え、歩数や発電量には換算しない。疑似信号と歩行デモは実装対象外。フォーム、クーポン、マイページは表示・交換体験用のサンプル。

## 権利表記

© 2026 SouldentiX. All rights reserved. [権利と利用条件](LICENSE)
