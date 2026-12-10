# GREE X コーポレートサイト（モーション プロトタイプ）

株式会社AnouV が制作する GREE X コーポレートサイトの、トップページのモーション実装です。
ビルド不要の静的サイト（HTML / CSS / JavaScript）で、ルートの `index.html` をそのまま配信できます。

## 構成

```
index.html        ページ本体
css/style.css     スタイル（サイズは 1920px 幅基準の単位 --u）
js/main.js        FV〜WHAT WE DO：ローダー、カルーセル、筆の回転、スクロール演出
js/lower.js       OUR WORKS 以降：墨の背景、横スクロール、NEWS / SEMINAR
vendor/           GSAP 3（gsap / ScrollTrigger / ScrollToPlugin）
assets/img/       画像（カルーセル、墨のマスク、事例サムネなど）
assets/fonts/     Oswald（英字見出し）
```

## ローカルで確認

```
python3 -m http.server 8000
# → http://localhost:8000/
```

`index.html` をファイルとして直接開くと、ブラウザによっては画像マスクが読み込めないため、簡易サーバー経由で開いてください。

## 公開（Vercel など）

ビルド設定は不要です。Framework Preset は「Other」、Output Directory はルート（`.`）のままでデプロイできます。

## ライセンス

GSAP（`vendor/`）は GreenSock の標準ライセンスに従います。画像・ロゴ等の素材はクライアント（GREE X）提供のもので、本リポジトリ外への再利用はできません。
