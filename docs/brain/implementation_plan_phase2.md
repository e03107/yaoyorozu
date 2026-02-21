# YAOYOROZU — Phase 2 実装計画（外部API連携）

## 概要

Phase 2 では、モックデータを本物の AI 生成データに置き換えます。  
Google Places API で地域の詳細情報を取得し、Gemini 2.0 Flash でキャラクター設定を生成、Imagen 3 でビジュアルを生成します。

---

## Proposed Changes

### Component: Backend (External Logic)

#### [NEW] `server/services/placesService.js`
- Google Places API (New) を呼び出し。
- `editorialSummary` や `types` を取得して地域のコンテキストを抽出。

#### [NEW] `server/services/aiService.js`
- **Gemini 2.0 Flash**: キャラクターカード（JSON）と地域特性テキストを生成。
- **Imagen 3**: キャラクターの立ち絵画像を生成。
- プロンプト管理（システムプロンプト、キャラクター生成ルール、IPセーフティ）。

#### [MODIFY] `server/index.js`
- `/api/session/start` 時にバックグラウンドで AI 生成フローを開始。
- ステータスポーリングに応じた進捗更新（Places取得 → キャラ生成 → 画像生成）。

---

### Component: Frontend

#### [MODIFY] `src/screens/CharacterScreen.tsx`
- バックエンドから返された正規の `imageUrl` を表示。
- （Phase 1 ですでに実装済みだが、接続を確認）。

---

## Verification Plan

### 自動テスト / 動作確認
- `node index.js` でサーバーを起動し、フロントエンドから実際にリクエストを飛ばす。
- ログで Google Places API のレスポンス内容を確認。
- ログで Gemini API のプロンプトと生成された JSON を確認。
- ブラウザ上で画像が表示されることを確認。

### 手動確認
- 異なる地名（「北海道 函館」「沖縄県 石垣島」など）を入力し、場所に応じたキャラクターが生成されるか確認。
- 禁忌や強みが地域性と紐付いているか確認。
