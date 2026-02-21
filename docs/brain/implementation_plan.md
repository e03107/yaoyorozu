# YAOYOROZU — Phase 0 実装計画

## 概要

Phase 0 はバックエンド・外部APIを一切使わず、  
**UI全体の遷移・クイズ・疑似生成** を完成させるフェーズです。  
ゲームの骨格を固め、Phase 1 以降でバックエンドを差し込める状態にします。

---

## User Review Required

> [!IMPORTANT]
> Phase 0 の実装完了後、Phase 1 に進む前に JSON 契約を双方で確認します。  
> `character_card`・`JudgeResult` スキーマは **この段階から固定** とし、以後変更しません。

> [!NOTE]
> 既存プロジェクトが `c:\git\YaoyorozuTRPG` にありますが、現時点ではテキスト仕様書のみが存在します。  
> Vite + React プロジェクトを **同ディレクトリ内に新規作成** します。

---

## Proposed Changes

### Component: Project Scaffold

#### [NEW] `c:\git\YaoyorozuTRPG\` （Vite + React + TypeScript）

- `npm create vite@latest . -- --template react-ts` で初期化
- 依存追加：`react-router-dom`（SPA ルーティング）
- スタイル：Vanilla CSS（`index.css` + 各コンポーネント CSS）
- Three.js は Phase 0 でも雛形のみ `import` して準備（実際の3D演出は Phase 1+）

```
src/
  types/           ← 型定義（CharacterCard, JudgeResult, Session等）
  data/
    mockCharacter.ts  ← Phase 0 用モックキャラ
    events.json       ← イベントカードデータ
  screens/
    TitleScreen.tsx
    GenerateScreen.tsx  ← クイズ含む
    SummonScreen.tsx
    CharacterScreen.tsx
    RoundScreen.tsx     ← Round1/2/3 共通コンポーネント
    ResultScreen.tsx
  components/
    QuizPanel.tsx       ← クイズ UI
    CharacterCard.tsx   ← キャラカード表示
    JudgePanel.tsx      ← 3GM 判定表示（モック）
  App.tsx               ← ルーティング
  main.tsx
```

---

### Component: 型定義

#### [NEW] `src/types/index.ts`

```typescript
export interface CharacterCard {
  name: string;
  tags: string[];
  persona: string;
  strengths: string[];
  taboo: string[];
  lore: string;
}

export interface JudgeScore {
  character_fit: number;   // 0–2
  challenge_fit: number;   // 0–2
  local_specificity: number; // 0–3
  total_score: number;
  verdict: 'great_success' | 'success' | 'partial' | 'fail';
  comment: string;
}

export interface JudgeResult {
  judges: {
    tradition: JudgeScore;
    festival: JudgeScore;
    guardian: JudgeScore;
  };
  majority_verdict: 'great_success' | 'success' | 'partial' | 'fail';
}

export interface SessionState {
  sessionId: string | null;
  placeName: string;
  localInfo: string;
  character: CharacterCard | null;
  localTraits: string | null;
  roundResults: (JudgeResult | null)[];
  currentRound: number;
}
```

---

### Component: 画面遷移

#### [MODIFY] `src/App.tsx`

React Router v6 を使用。`/` から始まる SPA。

| Route / State | Screen |
|---|---|
| `/` | TitleScreen |
| `/generate` | GenerateScreen |
| `/summon` | SummonScreen |
| `/character` | CharacterScreen |
| `/round/1` | RoundScreen (n=1) |
| `/round/2` | RoundScreen (n=2) |
| `/round/3` | RoundScreen (n=3) |
| `/result` | ResultScreen |

グローバル状態は **React Context**（`SessionContext`）で管理。

---

### Component: 各画面実装

#### TitleScreen
- 地名・ならでは情報の `<input>` 2つ
- 両方入力済みで「召喚開始」ボタン enabled
- Phase 0：ボタン押下で **疑似 session_id** を生成し、`/generate` へ遷移

#### GenerateScreen（クイズ + モック生成）
- **クイズ 3問**（`QuizPanel`）
  - 入力 → trim → toLowerCase → 完全一致判定
  - 正解時：「✅ 正解！」表示のみ
  - 各問独立（他問に影響なし）
- **ローディングUI**：疑似プログレスバー（3秒でdone）
- **スキップボタン**：クイズをスキップ（Quiz の inputs をクリア）
- **「召喚する」ボタン**：`progress=100%` で enabled → SummonScreen へ

**クイズ定義（固定）：**
```typescript
const QUIZ = [
  { q: "エクスペクト・〇〇〇ー〇〇", answer: "パトローナム" },
  { q: "月に代わって〇〇〇〇〇〇",   answer: "おしおきよ" },
  { q: "我が名は〇〇〇〇〇〇",       answer: "めぐみん" },
];
```

#### SummonScreen
- 召喚アニメーション（CSS/Three.js 雛形）
- 3秒後に CharacterScreen へ自動遷移

#### CharacterScreen
- `character_card` 全フィールドを表示
- 「冒険へ！」ボタン → `/round/1`

#### RoundScreen（共通コンポーネント、n=1/2/3）
- `events.json` から `round_level=n` のイベントをランダム選出
- イベントテキスト表示
- ユーザー回答 `<textarea>`
- 「判定を受ける」ボタン
  - Phase 0：**モック JudgeResult** を生成して JudgePanel に渡す
- JudgePanel 表示後、「次へ」ボタン
  - Round3 後 → `/result`

#### ResultScreen
- 各ラウンドの `majority_verdict` 一覧
- 総合評価（成功数 / 3）
- 「もう一度遊ぶ」→ `/`

---

### Component: データファイル

#### [NEW] `src/data/events.json`

各ラウンドにつき最低 3 イベントカード。

```json
[
  {
    "id": "r1_001",
    "round_level": 1,
    "title": "道に迷った旅人",
    "text": "見知らぬ旅人があなたに声をかけた。「この先の山道が土砂崩れで通れないと聞きました。別の道を知りませんか？」"
  },
  {
    "id": "r2_001",
    "round_level": 2,
    "title": "祭りの危機",
    "text": "地域の秋祭り前日、神輿を担ぐ若者が全員インフルエンザで倒れた。あなたはキャラクターとして何をする？"
  },
  {
    "id": "r3_001",
    "round_level": 3,
    "title": "古の封印",
    "text": "地域に伝わる古い封印が解けかけている。キャラクターの固有の力と地域の伝説を使い、封印を強化する方法を示せ。"
  }
]
```

（最終的に各ラウンド 5 枚以上を目標とするが、Phase 0 は最低 3 枚で DoD 達成）

#### [NEW] `src/data/mockCharacter.ts`

Phase 0 用のモックキャラ（実APIなし）。

```typescript
export const MOCK_CHARACTER: CharacterCard = {
  name: "霧舞ノ翁（きりまいのおきな）",
  tags: ["霧", "山岳", "静寂"],
  persona: "寡黙だが深い知恵を持つ山の守り神。霧の中から現れ、迷える者を導く。",
  strengths: ["霧による視界操作", "山の動植物との対話", "記憶の読み取り"],
  taboo: ["direct sunlight", "loud noise", "modern machinery"],
  lore: "霧よ、晴れよ。我が名において、道を示せ。"
};
```

---

## Verification Plan（Phase 0 DoD）

### 手動確認（Manual Testing）

開発サーバーを起動して以下を順番に確認：

```bash
cd c:\git\YaoyorozuTRPG
npm run dev
# → http://localhost:5173 をブラウザで開く
```

| # | 確認項目 | 期待結果 |
|---|---|---|
| 1 | Title画面表示 | 地名・ならでは情報の入力欄とボタンが表示される |
| 2 | ボタン disabled | 入力未完了でボタンが押せない |
| 3 | 入力 → 召喚開始 | Generate画面へ遷移し、ローディングとクイズ3問が表示される |
| 4 | クイズ回答（正解） | Q1に「パトローナム」→「✅ 正解！」表示 |
| 5 | クイズ回答（不正解） | 不正解時は何も表示されない（またはハズレ表示） |
| 6 | 召喚ボタン | 3秒後に enabled → 押下で Summon 画面へ |
| 7 | スキップ | スキップボタン押下でクイズ入力欄がクリアされる |
| 8 | Character画面 | モックキャラの全フィールドが表示される |
| 9 | Round 1 | イベントテキスト表示、回答入力、判定ボタン押下でモック判定結果表示 |
| 10 | Round 2 → 3 | 同様に遷移できる |
| 11 | Result画面 | 各ラウンド結果と総合評価が表示される |
| 12 | リプレイ | 「もう一度」ボタンで Title に戻る |

### TypeScript ビルド確認

```bash
npm run build
# エラーなしでビルドが完了すること
```
