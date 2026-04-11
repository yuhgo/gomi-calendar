# テスト環境セットアップ Plans.md

作成日: 2026-04-11

---

## Phase 1: Vitest セットアップ

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 1.1 | apps/web に vitest.config.ts を作成し、既存の vitest 依存を活用してテスト実行可能にする | `cd apps/web && pnpm test` がエラーなく完了する | - | cc:完了 |
| 1.2 | apps/web にサンプル単体テストを作成（日本語テストケース・AAAパターン） | テストが1件以上 pass する | 1.1 | cc:完了 |
| 1.3 | apps/worker に vitest を導入し vitest.config.ts を作成する | `cd apps/worker && pnpm test` がエラーなく完了する | - | cc:完了 |
| 1.4 | apps/worker にサンプル単体テストを作成（日本語テストケース・AAAパターン） | テストが1件以上 pass する | 1.3 | cc:完了 |
| 1.5 | packages/shared に vitest を導入し vitest.config.ts を作成する | `cd packages/shared && pnpm test` がエラーなく完了する | - | cc:完了 |
| 1.6 | packages/shared にサンプル単体テストを作成（日本語テストケース・AAAパターン） | テストが1件以上 pass する | 1.5 | cc:完了 |

## Phase 2: Playwright セットアップ（E2E テスト）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 2.1 | apps/web に Playwright を導入し playwright.config.ts を作成する | `cd apps/web && pnpm test:e2e` でブラウザが起動しテスト実行可能 | Phase 1 | cc:完了 |
| 2.2 | apps/web にサンプル E2E テストを作成（日本語テストケース・AAAパターン） | E2E テストが1件以上 pass する | 2.1 | cc:完了 |
