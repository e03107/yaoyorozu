# YAOYOROZU — 統合仕様書（管理用）

> 元資料：マスタープロンプト（最終統合版）＋ 仕様書_v0.9 ＋ 追加仕様書_ロード画面 v1.0  
> 最終更新：2026-02-21

---

## 0. プロダクト概要

| 項目 | 内容 |
|---|---|
| タイトル | YAOYOROZU |
| ジャンル | インタラクティブ地域キャラ生成ゲーム |
| プラットフォーム | Web（ブラウザ） |
| 技術スタック | Vite + React、Three.js（WebGL）、Node.js バックエンド |
| 外部API | Google Places API (New)、Gemini API |

**コンセプト：**  
日本国内の地名と「その場所ならでは情報」をもとに、Gemini が地域性に根ざした完全オリジナルキャラクターを生成。  
ユーザーはそのキャラを使い、3ラウンド制イベントを解決するインタラクティブゲーム。

---

## 1. 画面フロー

```
Title → Generate（クイズ） → Summon → Character → Round1 → Round2 → Round3 → Result → [Replay: Titleへ]
```

### 1-1. Title
- **表示**：タイトル「YAOYOROZU」、地名入力（必須）、ならでは情報入力（必須）、「召喚開始」ボタン
- **制御**：入力未完了は disabled
- **アクション**：ボタン押下 → `POST /api/session/start` → 成功後 Generate へ遷移

### 1-2. Generate（APIポーリング + クイズ）
- **表示**：ローディングUI、クイズ3問、スキップボタン、召喚ボタン（初期 disabled）
- **内部**：非同期でキャラ生成、`GET /api/session/:id/status` で状態監視
- **制御**：`status=done` で召喚ボタン enabled。クイズ未回答でも召喚可能。クイズは生成と独立。

### 1-3. Summon
- 演出画面（召喚アニメーション）

### 1-4. Character
- 生成キャラカード表示（`character_card` JSON の全フィールド）

### 1-5. Round 1 / 2 / 3
| ラウンド | テーマ |
|---|---|
| Round 1（易） | やさしいイベント |
| Round 2（中） | 地域性を絡めたイベント |
| Round 3（最難） | キャラ固有要素 1 つ参照必須（難度高め） |
- イベントは `events.json` からランダム選出
- ユーザーが回答入力 → `POST /api/session/:id/round/:n/judge` → 判定表示

### 1-6. Result
- 総スコア、ベストアンサー等を表示
- リプレイボタン → Title

---

## 2. クイズ仕様（ロード中コンテンツ、仕様書 v1.0）

| # | 問題文 | 正解 |
|---|---|---|
| Q1 | 「エクスペクト・〇〇〇ー〇〇」 | パトローナム |
| Q2 | 「月に代わって〇〇〇〇〇〇」 | おしおきよ |
| Q3 | 「我が名は〇〇〇〇〇〇」 | めぐみん |

**判定ロジック：** `trim()` → 小文字化 → 完全一致  
**正解時：** 「正解」表示のみ。ゲーム結果に影響しない。  
**スキップ：** 可能。未回答でも召喚ボタン有効化時に進行可。  
**ゲームへの影響：** なし（`character_card` スキーマに追加しない）

---

## 3. キャラクター生成仕様（IP安全）

キャラは **神固定ではなく、地域由来の完全オリジナル存在**。

**禁止：** 既存IP・商標・ブランド・著名人・作品名・特定作品連想  
**必須：** 日本国内の地理・文化・気候・産業等の地域性を反映

### `character_card` JSON スキーマ（固定・変更禁止）

```json
{
  "name": "string",       // キャラ名
  "tags": ["string"],     // セリフタグ配列
  "persona": "string",    // 性格・振る舞い
  "strengths": ["string"],// 強み
  "taboo": ["string"],    // 禁忌（ENG）
  "lore": "string"        // セリフ（短文）
}
```

---

## 4. API 契約（固定・変更禁止）

### POST `/api/session/start`
```json
// Request
{ "place_name": "string", "local_info": "string" }
// Response
{ "session_id": "string", "status": "running" }
```

### GET `/api/session/:id/status`
```json
// Response
{
  "status": "running|done|error",
  "progress": 0.0,
  "character": null,        // done時: CharacterCard
  "local_traits": null      // done時: string
}
```

### POST `/api/session/:id/quiz`
```json
// Request
{ "answers": ["string"], "correctness": [true], "skipped": false }
```

### POST `/api/session/:id/summon`
```json
// Response: CharacterCard
```

### POST `/api/session/:id/round/:n/judge`
```json
// Request
{
  "event_id": "string",
  "event_text": "string",
  "user_answer": "string",
  "place_name": "string",
  "local_traits": "string",
  "local_info": "string",
  "character": "CharacterCard"
}
// Response
{ "judge_result": "JudgeResult" }
```

---

## 5. 3AI同時判定仕様（API呼び出し 1回制限）

> **重要：** ラウンドごとに Gemini 呼び出しは 1回のみ。1レスポンスで 3人格分を返す。

### 評価軸

| 軸 | 点数 |
|---|---|
| character_fit | 0–2 |
| challenge_fit | 0–2 |
| local_specificity | 0–3（最重要） |

### verdict（合計点による）

| 点数 | verdict |
|---|---|
| 6–7 | great_success |
| 4–5 | success |
| 2–3 | partial |
| 0–1 | fail |

**ペナルティ：** generic（どこにでも通じる）回答は `local_specificity` を最大1に制限。  
**ボーナス：** キャラ固有の地名・地域性の不思議・伝説を活用した場合に加点。

### 3人格

| ID | キャラ | 重視 |
|---|---|---|
| tradition | 伝統の神 | 地域性 |
| festival | 祭りの神 | エンタメ・面白さ |
| guardian | 守護の神 | 整合性 |

### `JudgeResult` JSON スキーマ（固定・変更禁止）

```json
{
  "judges": {
    "tradition": {
      "character_fit": 0,
      "challenge_fit": 0,
      "local_specificity": 0,
      "total_score": 0,
      "verdict": "fail",
      "comment": "string"
    },
    "festival": { /* 同上 */ },
    "guardian": { /* 同上 */ }
  },
  "majority_verdict": "great_success|success|partial|fail"
}
```

**多数決ルール：** `success` 以上が 2人以上 → ラウンド成功。`majority_verdict` 必須。

---

## 6. Gemini プロンプト方針

| 呼び出し | 目的 | 回数 |
|---|---|---|
| traits生成 | 地名からlocal_traits抽出 | 1 |
| キャラ生成 | character_card生成 | 1 |
| ラウンド判定（Round1） | 3人格同時判定 | 1 |
| ラウンド判定（Round2） | 〃 | 1 |
| ラウンド判定（Round3） | 〃 | 1 |
| **合計** | | **最大5回** |

全レスポンスは JSON 固定。パース失敗時はフォールバック処理必須。

---

## 7. セキュリティ（ハッカ対策）

- GCP APIキーは **HTTP referrer** で制限（localhost + 本番URL）
- 必要最小APIのみ有効化：Places API (New)、（Maps JavaScript API はオプション）
- dev/prod でキーを分離（現時点では必須ではない）
- バックエンド必須（APIキーをフロントに露出しない）

---

## 8. Definition of Done（DoD）

### 必須（Must）
- [ ] 地名入力 → Places取得 → traits → キャラ生成
- [ ] Round 1–3 で遊べる
- [ ] 3GM 判定が表示され、結果が出る
- [ ] リザルト表示（総スコア・ベストアンサー等）
- [ ] API失敗時にゲームが止まらない（フォールバック）

### オプション（未決定）
- Vercel デプロイ（本番ドメイン・タパス連携）
- 地図表示（Maps JavaScript API 追加有無）
- Three.js 演出の最終ライン（キャラ表示：2Dカード vs 3D表示）
- ユーザー入力形式（自由記述 vs 択一選択＋セリフハイブリッド）
- イベントカード数（最低：各ラウンド3枚 / 最多：各ラウンド10枚）
- 召喚キャラ数（最低：4体 / 最多：10体）
- 3GM 人格描写（どこまで個性を出すか）
- レイテンシ対策（キャッシュ or 並列実行 or ビジュアルで隠す）
- ラウンド最終判定（閾値・スコア・great_success ボーナス）

---

## 9. フェーズ実装計画

| Phase | 内容 | APIオン |
|---|---|---|
| **Phase 0** | UI遷移完成・疑似生成・クイズ実装 | なし |
| **Phase 1** | バックエンド追加（疑似生成） | なし |
| **Phase 2** | Places接続・Gemini接続（traits+char+judge×3） | あり |
| **Phase 3** | 3ラウンド完成・Result完成 | あり |

---

## 10. 禁止事項（絶対守ること）

| 禁止 | 理由 |
|---|---|
| 判定APIを3回呼ぶ | API費用・仕様違反 |
| クイズをゲーム結果に影響させる | 仕様違反 |
| JSON契約変更 | 上位互換性破壊 |
| IP安全違反 | 法的リスク |
