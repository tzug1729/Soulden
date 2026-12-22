# ソルデン 研究版

PVDF圧電素子の手押し試験で、ESP32から受信した波形と押下回数を記録するWebアプリです。記録はブラウザのメモリで処理し、CSVで保存できます。

## GitHub Pages

1. このフォルダをリポジトリのルートとし、隠しファイルの .github/workflows/pages.yml と .gitignore を含めて main にプッシュします。
2. GitHubの Settings → Pages → Build and deployment → Source で GitHub Actions を選びます。
3. Actions → Publish Solden → Run workflow で main を指定します。以後は main へのプッシュ時に更新されます。

公開URLはデプロイ結果に表示されます。[GitHub Pages の設定ガイド](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

配信対象はワークフローに列挙したファイルだけです。公開リポジトリでは配信対象外でもコミットした資料を閲覧できるため、コミット前に対象ファイルを確認してください。

## ローカル起動

PCでは index.html をChromeまたはEdgeで開く。接続機能が使えない場合はこのフォルダで次を実行し、http://localhost:8000 を開く。

    python -m http.server 8000 --bind 127.0.0.1

iPhoneで試す場合は index.html、style.css、ルートのJSファイル5本、docs/icon.png を同じ構成でHTTPS配信し、Bluefyで開く。Safari標準での直接接続は想定しない。資料を含むtmpは配信不要。

## 実機試験

1. ESP32を起動し、nRF Connectなど他の接続を解除する。機器を接続 → 機器を選択 → Solden の順に進む。
2. 条件「静止」で記録を開始。無荷重のまま40通知を待つ。30秒間の誤検出数を記録し停止する。
3. 目視回数を入力し、CSVを保存。ダウンロード先や「ファイル」で開き、件数、最終行の回数、試行条件を確認する。ページを閉じると記録は消える。
4. 「次の計測へ」から手押し10回を試す。押下で最小値が下がるか確認する。逆極性では検出結果を採用しない。初期の検出設定は未校正。静止幅は無荷重時の変動を踏まえて調整する。
5. 記録途中の切断時にCSVのend_statusがinterruptedになること、再接続後に前の記録が混入しないことを確認する。

接続後、記録開始までの通知は保存しない。手押し試験では押下回数だけを数え、歩数や発電量には換算しない。疑似信号と歩行デモは実装対象外。フォーム、クーポン、マイページは表示・交換体験用のサンプル。

## 権利表記

© 2026 SouldentiX. All rights reserved. [権利と利用条件](LICENSE)
