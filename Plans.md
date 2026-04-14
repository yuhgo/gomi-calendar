# 地区タブUI改善 Plans.md

作成日: 2026-04-14

## 背景・目的

現在の地区切り替えUIはドロップダウン（HeroUI `Select`）を使用しているが、以下の課題がある:

- ドロップダウンが目立たず、地区選択できることに気づきにくい
- 「開く → 選ぶ」の2ステップ操作が必要
- 地区数が最大2個（FeaturePlan.md による上限）なのにドロップダウンはオーバースペック

**改善方針**: HeroUI の `Tabs` コンポーネントを使い、地区ごとにタブで画面を分ける。各タブ内にその地区のごみカードを表示する。タブの選択状態は TanStack Router の既存 `validateSearch` + `navigate` パターンで URL search params と同期する（新規ライブラリの追加なし）。将来のログイン機能追加後は、ユーザーに紐づく地区（最大2地区）のみをタブ表示する。

### 技術選定

- **タブUI**: HeroUI `Tabs`（`TabsRoot`, `TabList`, `Tab`, `TabPanel`）
- **URL状態管理**: TanStack Router の `validateSearch` + `navigate`（既存パターンをそのまま活用）

### 開発アプローチ

**TDD（テスト駆動開発）**: E2E テスト（Playwright）を先に書き、失敗を確認してから実装に進む（Red → Green フロー）。

---

## Phase 1: E2E テスト作成（Red）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 1.1 | トップページのタブUI E2E テストを `e2e/home.test.ts` に追加。テストケース: (1) 地区名のタブが表示される (2) タブ切り替えでごみカードの内容が地区に応じて変わる (3) タブ切り替えで URL の `regionId` が更新される (4) URL に `regionId` を指定してアクセスすると対応するタブが選択される | テストが存在し、現状の実装（ドロップダウン）では **失敗する** ことを確認 | - | cc:完了 |
| 1.2 | カレンダーページのタブUI E2E テストを `e2e/calendar.test.ts` に追加。テストケース: (1) 地区名のタブが表示される (2) タブ切り替えでカレンダーのごみ情報が地区に応じて変わる (3) タブ切り替えで URL の `regionId` が更新される | テストが存在し、現状の実装（ドロップダウン）では **失敗する** ことを確認 | - | cc:完了 |
| 1.3 | `pnpm test:e2e` を実行し、追加したテストが全て失敗（Red）することを確認 | 新規テストが失敗し、既存テストは pass する | 1.1, 1.2 | cc:完了 |

## Phase 2: RegionTabs コンポーネント作成（Green）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 2.1 | HeroUI `Tabs` を使った `RegionTabs` コンポーネントを作成。props で `regions`, `selectedRegionId`, `onRegionChange` を受け取る | `RegionTabs` が地区名をタブとして表示し、タブ切り替え時に `onRegionChange` コールバックが呼ばれる | Phase 1 | cc:TODO |

## Phase 3: 各ページにタブ適用（Green）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 3.1 | `routes/index.tsx` の `RegionSelector`（ドロップダウン）を `RegionTabs` に置き換え | タブ切り替えで地区が変わり、対応するごみカード（今日・明日・明後日）が表示される。URL の `regionId` が同期される | Phase 2 | cc:TODO |
| 3.2 | `routes/calendar.tsx` の `RegionSelector`（ドロップダウン）を `RegionTabs` に置き換え | タブ切り替えで地区が変わり、カレンダー＋選択日のごみカードが地区に応じて更新される。URL の `regionId` が同期される | Phase 2 | cc:TODO |

## Phase 4: 旧コンポーネント削除・整理

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 4.1 | `RegionSelector.tsx` を削除し、import を全箇所から除去 | `RegionSelector` への参照が 0 件。`pnpm check` がエラーなく通る | Phase 3 | cc:TODO |

## Phase 5: テスト通過・動作確認（Green 確認）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 5.1 | Phase 1 で追加した E2E テストが全て pass する | `pnpm test:e2e` で新規タブUIテストが全て Green になる | Phase 4 | cc:TODO |
| 5.2 | 既存の Vitest・Playwright テストが pass する | `pnpm test` と `pnpm test:e2e` がエラーなく通る | 5.1 | cc:TODO |
| 5.3 | dev server でトップページ・カレンダーページのタブ切り替えを目視確認 | 両ページでタブが正しく表示・切り替えでき、ごみ情報が正しく表示される | 5.2 | cc:TODO |
