# 実行基盤は Cloudflare Workers にする

## 状態

有効

## 背景

フロントエンドの配信、API、リアルタイムの同期、データの保存、PDF の保存を、どの基盤で行うかを決める必要があった。保存したデータは、使われない期間があっても残したい。

## 決めたこと

フロントエンドは Cloudflare Workers から配信し、API も Cloudflare Workers で動かす。同期、データの保存、PDF の保存については、Cloudflare のサービス（Durable Objects、D1、R2 など）を先に検討し、どれを何に使うかは別の ADR で決める。

## 理由

- チームに Cloudflare Workers を使ったことがある人が多い
- フロントエンドの配信、API、同期、データベース、ファイルの保存に使うサービスが同じ基盤にあり、Worker から直接利用できる（[Bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)、[Static Assets](https://developers.cloudflare.com/workers/static-assets/)）
- サーバーを自分たちで運用しないので、安定して動かしやすいと判断した
- 無料プランについて、使われない期間が続くとデータが削除される、または利用が停止されるという記載は、読んだ料金のページにはなかった（[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)、[D1](https://developers.cloudflare.com/d1/platform/pricing/)、[R2](https://developers.cloudflare.com/r2/pricing/)）

## 検討したほかの案

### Supabase

無料プランのプロジェクトは1週間使われないと一時停止される。復元できるのは一時停止から1年以内に限られる（[Pricing](https://supabase.com/pricing)、[Upgrading](https://supabase.com/docs/guides/platform/upgrading)）。使われない期間があってもデータを残したいという条件に合わないので採用しなかった。

### Google Cloud とオンプレミスのサーバー

技術的な興味はあるが、安定して動かすことを優先して採用しなかった。詳しい比較はしていない。
