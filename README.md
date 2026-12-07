# 設計ノート · YAML Design Viewer

設計書の正本はYAML。人はタブ付きの画面で確認し、必要なときだけ原文を編集できます。

**[GitHub Pagesで試す](https://sssan-00.github.io/yaml-design-viewer/)** · **[index.htmlを取得](https://github.com/SSsan-00/yaml-design-viewer/blob/main/index.html)**

## オフラインで使う

公開ページの「HTMLを保存」で `index.html` を保存し、ブラウザで開きます。CSS・JavaScript・YAMLパーサー・架空のサンプル・AI向けプロンプトは、この1ファイルに含まれます。セットアップ、CDN、サーバー、APIキーは不要です。

- 「YAMLを開く」でUTF-8のYAMLを読むか、「YAMLを編集」に貼り付けます。
- 「プレビューに反映」で検証します。エラー時は、最後に検証できた設計書の表示を維持し、エラーの箇所を表示します。
- 「YAMLを保存」は検証済みの原文をダウンロードします。元ファイルは上書きしません。編集内容はブラウザに自動保存されないので、終了前にダウンロードしてください。
- 「AI向けプロンプト」をコピーし、必要な要件とともに利用するAIへ渡せます。ビューア自身はファイルや原文を外部へ送信しません。

## 対応形式

組み込みサンプルが形式の見本です。文書は `version: 1`。タブ名と順序は自由で、セクションの型は `text`（文章）、`steps`（手順）、`table`（表）です。セクション・行にIDを付け、`refs` で相互参照できます。未知の項目、重複キー・ID、参照切れは検証で拒否します。文書中に書かれた文字は画面でテキストとして扱い、HTMLやMarkdownとして実行・解釈しません。

上限は256 KiB、12タブ、各40セクション。以前の版との比較はお試し版には含めていません。

## ブラウザ検証（開発者向け、利用時は不要）

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/smoke.cjs
node tests/smoke.cjs https://sssan-00.github.io/yaml-design-viewer/
```

`CHROME_PATH` に既存のChrome実行ファイルを指定することもできます。YAML読み取りには同梱の [js-yaml 5.5.1](https://github.com/nodeca/js-yaml/tree/5.5.1) を使用し、同ライブラリのライセンス表記はHTMLに収録しています。
