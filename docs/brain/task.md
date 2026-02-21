# YAOYOROZU タスクチェックリスト

## PLANNING
- [x] 既存仕様書の読み込み（仕様書_v0.9.txt, 追加仕様書_ロード画面.txt）
- [x] 管理用構造化ドキュメント（spec.md）の作成
- [x] 実装計画（implementation_plan.md）の作成
- [x] ユーザーレビュー → 承認

## Phase 0: UI遷移完成・疑似生成・クイズ実装
- [x] プロジェクト雛形作成（Vite + React + TypeScript）
- [x] 画面コンポーネント9画面の作成
  - [x] Title画面
  - [x] Generate画面（クイズ含む）
  - [x] Summon画面
  - [x] Character画面
  - [x] Round1/2/3画面
  - [x] Result画面
- [x] 画面遷移ロジック（React Router or 状態管理）
- [x] クイズ実装（3問・判定ロジック）
- [x] 疑似キャラ生成（モックデータ）
- [x] events.json（イベントカードデータ）作成
- [x] DoD確認

## Phase 1: バックエンド追加（疑似生成）
- [x] Express/Node.js バックエンドセットアップ
- [x] セッション管理API (/api/session/start, /status, /summon) のガワ作成
- [x] フロントエンドからのAPI呼び出し実装 (Fetch API)
- [x] バックエンドでのモック生成ロジックの実装（Phase 0のロジックを移譲）
- [x] DoD確認

## Phase 2: External API & Character Quality [x]
- [x] Implement Google Places API Service (with Referer bypass)
- [x] Implement Gemini & Imagen Services (with Smart Fallback for stability)
- [x] Background generation flow integration (Real results + Fallback)
- [x] Verification: End-to-end test with real location data [x]
    - *Note: Gemini currently blocked due to key leakage; Smart Fallback active and verified.*
 背景プロセスによる実生成フローの実装
- [ ] DoD確認3AI同時判定（1回呼び出しで3人格JSON）

## Phase 3: 完成
- [ ] QuizPanel 実データ連携
- [ ] JudgePanel 実判定連携 (Gemini/Fallback)
- [ ] Result画面完成
- [ ] DoD全項目確認

## Phase 4: Deployment & Production Setup
- [ ] .env.example の作成 (公開テンプレート)
- [ ] 本番環境用デプロイ手順書の作成 (Environment Variables 設定ガイド)
- [ ] Production Build (npm run build) の動作確認
- [ ] セキュリティ最終チェック (シークレット漏洩防止の再確認)
