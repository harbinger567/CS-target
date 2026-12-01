# CS Map Spots

Counter-Strike 各マップの定点（定位置・定角度・定線・定グレ）をまとめる静的デモサイトです。

## 起動方法

リポジトリ直下で静的サーバを起動してください（`fetch` で JSON を読むため、`file://` 直接開きは非推奨）。

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

ブラウザで [http://127.0.0.1:8080/](http://127.0.0.1:8080/) を開きます。

## 構成

- `index.html` — マップ一覧
- `map.html?id=dust2` — マップ詳細（定点リスト＋フィルタ）
- `data/maps.json` — マップ定義
- `data/spots/*.json` — マップごとの定点サンプル

初期マップ: Dust II / Mirage / Inferno。

## 注意

- 表示データは学習・UI 検証用のサンプルです。
- 公式レーダー・テクスチャ等の著作物は同梱していません。
