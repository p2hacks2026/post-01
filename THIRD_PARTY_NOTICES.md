# Third-Party Notices

本プロジェクト（Premote）のオリジナルコードおよびチーム制作アセット（`public/favicon.svg`、`public/ogp.png`、`src/components/premote-logo-dark.svg`、`src/components/premote-logo-light.svg`、`src/features/exclamation/icons/*.svg` 等）は [LICENSE](LICENSE)（MIT License, Copyright (c) 2026 FUtureNova）のもとで提供されます。

本書では、本プロジェクトが同梱または利用しているすべてのサードパーティソフトウェア、静的ランタイムアセット、フォント、外部 AI モデル、および主要な開発・ビルドツールのライセンスと著作権表示を記載します。記載内容は実際のインストール済みパッケージ（`node_modules/` の `package.json`・`LICENSE`・付随ライセンスファイル）に基づきます。

---

## 1. ランタイム同梱パッケージ一覧

### 1.1 npm ランタイム依存（直接依存 16 件・必須推移的依存 26 件・計 42 件）

| パッケージ | バージョン | 依存種別 | ライセンス | 著作権表示 |
| --- | --- | --- | --- | --- |
| `@babel/runtime` | 8.1.5 | 推移的 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| `@base-ui/react` | 1.9.0 | 直接 | MIT | Copyright (c) 2019 Material-UI SAS |
| `@base-ui/utils` | 0.5.0 | 推移的 | MIT | Copyright (c) 2019 Material-UI SAS |
| `@floating-ui/core` | 1.8.0 | 推移的 | MIT | Copyright (c) 2021-present Floating UI contributors |
| `@floating-ui/dom` | 1.8.0 | 推移的 | MIT | Copyright (c) 2021-present Floating UI contributors |
| `@floating-ui/react-dom` | 2.1.9 | 推移的 | MIT | Copyright (c) 2021-present Floating UI contributors |
| `@floating-ui/utils` | 0.2.12 | 推移的 | MIT | Copyright (c) 2021-present Floating UI contributors |
| `@fontsource/line-seed-jp` | 5.3.2 | 直接 | OFL-1.1 | © LY Corporation（Fontsource パッケージ表記: Google Inc.） |
| `@fontsource/noto-sans-jp` | 5.3.2 | 直接 | OFL-1.1 | (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.（Fontsource パッケージ表記: Google Inc.） |
| `@tabler/icons` | 3.55.0 | 推移的 | MIT | Copyright (c) 2020-2026 Paweł Kuna |
| `@tabler/icons-react` | 3.55.0 | 直接 | MIT | Copyright (c) 2020-2026 Paweł Kuna |
| `@tanstack/history` | 1.162.5 | 推移的 | MIT | Copyright (c) 2021-present Tanner Linsley |
| `@tanstack/react-router` | 1.170.46 | 直接 | MIT | Copyright (c) 2021-present Tanner Linsley |
| `@tanstack/react-store` | 0.11.4 | 推移的 | MIT | Copyright (c) 2021 Tanner Linsley |
| `@tanstack/router-core` | 1.171.39 | 推移的 | MIT | Copyright (c) 2021-present Tanner Linsley |
| `@tanstack/store` | 0.11.3 | 推移的 | MIT | Copyright (c) 2021 Tanner Linsley |
| `class-variance-authority` | 0.7.1 | 直接 | Apache-2.0 | Copyright 2022 Joe Bell |
| `clsx` | 2.1.1 | 推移的 | MIT | Copyright (c) Luke Edwards &lt;luke.edwards05@gmail.com&gt; (lukeed.com) |
| `cookie-es` | 3.1.1 | 推移的 | MIT | Cookie-es copyright (c) Pooya Parsa &lt;pooya@pi0.io&gt;（派生元著作権表示は第 5 節参照） |
| `d3-array` | 3.2.5 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-cloud` | 2.0.1 | 直接 | BSD-3-Clause | Copyright (c) 2013, Jason Davies |
| `d3-color` | 3.1.1 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-format` | 3.1.3 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-interpolate` | 3.0.2 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-random` | 3.0.1 | 直接 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-scale` | 4.0.2 | 直接 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-time` | 3.1.1 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-time-format` | 4.1.1 | 推移的 | ISC | Copyright 2010-2026 Mike Bostock |
| `drizzle-orm` | 1.0.0-rc.6 | 直接 | Apache-2.0 | Drizzle Team |
| `hono` | 5.0.0 | 直接 | MIT | Copyright (c) 2021 - present, Yusuke Wada and Hono contributors |
| `internmap` | 2.0.3 | 推移的 | ISC | Copyright 2021 Mike Bostock |
| `isbot` | 5.2.5 | 推移的 | Unlicense | Public Domain (The Unlicense / omrilotan/isbot) |
| `pdfjs-dist` | 6.5.438 | 直接 | Apache-2.0 | Copyright 2024 Mozilla Foundation（付随ランタイムアセットは 1.3 節参照） |
| `qrcode.react` | 4.2.0 | 直接 | ISC（同梱 `qrcodegen` は MIT） | Copyright (c) 2015, Paul O’Shannessy / 同梱 QR Code Generator: Copyright (c) Project Nayuki |
| `react` | 19.3.1 | 直接 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `react-dom` | 19.3.1 | 直接 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `reselect` | 5.3.0 | 推移的 | MIT | Copyright (c) 2015-2018 Reselect Contributors |
| `scheduler` | 0.28.0 | 推移的 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `seroval` | 1.8.5 | 推移的 | MIT | Copyright (c) 2025 Alexis Munsayac &lt;alexis.munsayac@gmail.com&gt; |
| `seroval-plugins` | 1.8.1 | 推移的 | MIT | Copyright (c) 2025 Alexis Munsayac &lt;alexis.munsayac@gmail.com&gt; |
| `use-sync-external-store` | 1.7.0 | 推移的 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `zod` | 4.6.7 | 直接 | MIT | Copyright (c) 2025 Colin McDonnell |

### 1.2 オプショナル推移的依存（Node.js 向け・本番ブラウザ / Workers ビルドには非同梱）

`pdfjs-dist` は Node.js 環境向けの `optionalDependencies` として `@napi-rs/canvas` を宣言しており、インストール環境に応じたネイティブバイナリパッケージとともに `node_modules/` に展開されます（計 2 パッケージ、1.1 節と合わせてランタイム依存ツリー総計 44 パッケージ）。本アプリの PDF 描画はブラウザ上で実行されるため、これらは本番配布物には含まれません。

| パッケージ | バージョン | 依存種別 | ライセンス | 著作権表示 |
| --- | --- | --- | --- | --- |
| `@napi-rs/canvas` | 1.2.1 | 推移的（オプショナル） | MIT（一部 BSD-3-Clause） | Copyright (c) 2020 lynweklm@gmail.com（同梱 `broken_image.png`: Copyright 2015 The Chromium Authors） |
| `@napi-rs/canvas-<platform>`（例: `@napi-rs/canvas-darwin-arm64`） | 1.2.1 | 推移的（オプショナル） | MIT | Copyright (c) 2020 lynweklm@gmail.com |

### 1.3 `pdfjs-dist` 静的コピーアセット（`vite.config.ts` → `dist/client/pdfjs/`）

`vite.config.ts` の `vite-plugin-static-copy` により、`node_modules/pdfjs-dist/` 配下の `cmaps/`・`iccs/`・`standard_fonts/`・`wasm/` をビルド出力の `pdfjs/` 配下へそのままコピーして静的配信しています。各ディレクトリには以下のサードパーティファイルおよび付随ライセンスファイルが含まれており、配信ディレクトリ内にも各ライセンスファイルがそのまま保持されます。

| 配置先 | 対象ファイル | 付随ライセンスファイル | ライセンス | 著作権表示 |
| --- | --- | --- | --- | --- |
| `pdfjs/cmaps/` | PDF 用 CMap ファイル群 | `cmaps/LICENSE` | BSD-3-Clause | Copyright 1990-2009 Adobe Systems Incorporated |
| `pdfjs/iccs/` | `CGATS001Compat-v2-micro.icc` | `iccs/LICENSE` | CC0-1.0 | CC0 1.0 Universal（Public Domain Dedication） |
| `pdfjs/standard_fonts/` | `Foxit*.pfb` | `standard_fonts/LICENSE_FOXIT` | BSD-3-Clause | Copyright 2014 PDFium Authors |
| `pdfjs/standard_fonts/` | `LiberationSans-*.ttf` | `standard_fonts/LICENSE_LIBERATION` | GPL-2.0 with Font Exception | Copyright © 2007-2011 Red Hat, Inc. |
| `pdfjs/wasm/` | `jbig2.wasm`、`jbig2_nowasm_fallback.js` | `wasm/LICENSE_JBIG2`、`wasm/LICENSE_PDFJS_JBIG2` | BSD-3-Clause / Apache-2.0 | Copyright 2014 The PDFium Authors / Copyright 2026 Mozilla Foundation |
| `pdfjs/wasm/` | `openjpeg.wasm`、`openjpeg_nowasm_fallback.js` | `wasm/LICENSE_OPENJPEG`、`wasm/LICENSE_PDFJS_OPENJPEG` | BSD-2-Clause | Copyright (c) 2001-2014 Universite catholique de Louvain (UCL) et al. / Copyright (c) 2024, Mozilla Foundation |
| `pdfjs/wasm/` | `qcms_bg.wasm` | `wasm/LICENSE_QCMS`、`wasm/LICENSE_PDFJS_QCMS` | MIT | Copyright (C) 2009-2024 Mozilla Corporation / Copyright (C) 1998-2007 Marti Maria / Mozilla Foundation |
| `pdfjs/wasm/` | `quickjs-eval.wasm`、`quickjs-eval.js` | `wasm/LICENSE_QUICKJS`、`wasm/LICENSE_PDFJS_QUICKJS` | MIT | Copyright (c) 2017-2021 Fabrice Bellard / Copyright (c) 2017-2021 Charlie Gordon / Copyright (c) 2026 Mozilla Foundation |

> **注記（Liberation Sans フォントについて）:** `pdfjs/standard_fonts/LiberationSans-*.ttf` は Red Hat Liberation Font Software License Agreement（GNU General Public License v.2 with Font Exception）のもとで配布されています。これらは PDF にフォントが埋め込まれていない場合の代替描画用として独立した静的ファイルで配信されるものであり（GPL-2.0 第 2 条の単なる集積に該当し、本アプリケーションのソースコードへはリンクされません）、さらに Font Exception によりフォントを用いて生成された出力物への GPL 波及も除外されています。配信先（`pdfjs/standard_fonts/LICENSE_LIBERATION`）にもライセンス本文をそのまま同梱しており、第 5 節にも全文を記載しています。対応するソースファイルは上流の [Mozilla PDF.js](https://github.com/mozilla/pdf.js) および [Liberation Fonts](https://github.com/liberationfonts/liberation-fonts) より入手可能です。

---

## 2. 同梱フォント（SIL Open Font License 1.1）

本プロジェクトは以下の 2 書体を Fontsource パッケージ経由で同梱・配信し、HTML エクスポート出力（`src/features/html-export/embed-fonts.ts`）にも各書体の著作権表示および SIL OFL 1.1 全文を埋め込んでいます。各フォントの著作権表示は Fontsource のパッケージ内 `LICENSE` 冒頭表記（`Google Inc.`）ではなく、woff2 の `name` テーブルおよび公式配布元と一致させています。

- **LINE Seed JP**（`@fontsource/line-seed-jp` 5.3.2）
  - 著作権表示: `LINE Seed JP: © LY Corporation`
  - ライセンス: SIL Open Font License, Version 1.1（OFL-1.1）
- **Noto Sans JP**（`@fontsource/noto-sans-jp` 5.3.2）
  - 著作権表示: `Noto Sans JP: (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.`
  - ライセンス: SIL Open Font License, Version 1.1（OFL-1.1）

---

## 3. 外部 AI モデル

本プロジェクトのバックエンド（`worker/word-extraction.ts`）では、Cloudflare Workers AI 上でホストされている以下のオープンウェイトモデルを API 経由で呼び出し、コメントからのワードクラウド用語抽出に利用しています。モデルのウェイトファイル自体は本リポジトリおよび配布物に含まれません。

| モデル ID | モデル名 | 提供元 | ライセンス | 用途 |
| --- | --- | --- | --- | --- |
| `@cf/google/gemma-4-26b-a4b-it` | Gemma 4 26B A4B Instruct | Google DeepMind | Apache-2.0 | コメントからの反応ワード抽出・名寄せ |

---

## 4. 主要開発・ビルドツール一覧

以下は開発・ビルド・型検査・lint / format・テスト・マイグレーション・Storybook のために使用するツール群（`package.json` の `devDependencies` および `packageManager`）であり、本番のランタイム配布物には同梱されません。

| ツール / パッケージ | バージョン | ライセンス | 著作権表示 / 提供元 |
| --- | --- | --- | --- |
| `bun`（`packageManager`） | 1.3.14 | MIT | Oven / Bun contributors |
| `wrangler` | 4.171.1 | MIT OR Apache-2.0 | Cloudflare, Inc. |
| `@cloudflare/vite-plugin` | 1.72.1 | MIT | Cloudflare, Inc. |
| `@cloudflare/vitest-plugin` | 1.10.4 | MIT | Cloudflare, Inc. |
| `vite` | 8.4.2 | MIT | Copyright (c) 2019-present, VoidZero Inc. and Vite contributors |
| `@vitejs/plugin-react` | 6.3.1 | MIT | Copyright (c) 2019-present, Yuxi (Evan) You and Vite contributors |
| `vite-plugin-static-copy` | 4.1.1 | MIT | Copyright (c) 2021 sapphi-red |
| `@tanstack/router-plugin` | 1.170.0 | MIT | Copyright (c) 2021-present Tanner Linsley |
| `tailwindcss` | 4.3.5 | MIT | Copyright (c) Tailwind Labs, Inc. |
| `@tailwindcss/vite` | 4.3.5 | MIT | Copyright (c) Tailwind Labs, Inc. |
| `typescript` | 7.0.2 | Apache-2.0 | Microsoft Corp. |
| `@types/react` | 19.3.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/react-dom` | 19.3.0 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-random` | 3.0.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-scale` | 4.0.9 | MIT | Copyright (c) Microsoft Corporation. |
| `vitest` | 5.1.2 | MIT | Copyright (c) 2021-Present VoidZero Inc. and Vitest contributors |
| `storybook` | 11.0.2 | MIT | Storybook contributors |
| `@storybook/react-vite` | 11.0.2 | MIT | Storybook contributors |
| `oxlint` | 1.97.0 | MIT | Copyright (c) 2024-present VoidZero Inc. & Contributors |
| `oxlint-tsgolint` | 7.0.2009 | MIT | Copyright (c) 2025 July-present VoidZero Inc. & Contributors |
| `oxfmt` | 0.82.0 | MIT | Copyright (c) 2024-present VoidZero Inc. & Contributors |
| `drizzle-kit` | 1.0.0-rc.6 | MIT | Drizzle Team |

---

## 5. 各ライセンス本文・NOTICE 全文

### 5.1 MIT License

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 5.2 Apache License, Version 2.0

```text
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS
```

### 5.3 ISC License

```text
ISC License

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```

### 5.4 BSD 3-Clause License

```text
BSD 3-Clause License

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### 5.5 BSD 2-Clause License

```text
BSD 2-Clause License

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### 5.6 The Unlicense

```text
This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.

In jurisdictions that recognize copyright laws, the author or authors
of this software dedicate any and all copyright interest in the
software to the public domain. We make this dedication for the benefit
of the public at large and to the detriment of our heirs and
successors. We intend this dedication to be an overt act of
relinquishment in perpetuity of all present and future rights to this
software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <http://unlicense.org/>
```

### 5.7 SIL Open Font License, Version 1.1

```text
LINE Seed JP: © LY Corporation
Noto Sans JP: (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

### 5.8 CC0 1.0 Universal（`pdfjs-dist/iccs/LICENSE`）

```text
CC0 1.0 Universal

Statement of Purpose

The laws of most jurisdictions throughout the world automatically confer
exclusive Copyright and Related Rights (defined below) upon the creator and
subsequent owner(s) (each and all, an "owner") of an original work of
authorship and/or a database (each, a "Work").

Certain owners wish to permanently relinquish those rights to a Work for the
purpose of contributing to a commons of creative, cultural and scientific
works ("Commons") that the public can reliably and without fear of later
claims of infringement build upon, modify, incorporate in other works, reuse
and redistribute as freely as possible in any form whatsoever and for any
purposes, including without limitation commercial purposes. These owners may
contribute to the Commons to promote the ideal of a free culture and the
further production of creative, cultural and scientific works, or to gain
reputation or greater distribution for their Work in part through the use and
efforts of others.

For these and/or other purposes and motivations, and without any expectation
of additional consideration or compensation, the person associating CC0 with a
Work (the "Affirmer"), to the extent that he or she is an owner of Copyright
and Related Rights in the Work, voluntarily elects to apply CC0 to the Work
and publicly distribute the Work under its terms, with knowledge of his or her
Copyright and Related Rights in the Work and the meaning and intended legal
effect of CC0 on those rights.

1. Copyright and Related Rights. A Work made available under CC0 may be
protected by copyright and related or neighboring rights ("Copyright and
Related Rights"). Copyright and Related Rights include, but are not limited
to, the following:

  i. the right to reproduce, adapt, distribute, perform, display, communicate,
  and translate a Work;

  ii. moral rights retained by the original author(s) and/or performer(s);

  iii. publicity and privacy rights pertaining to a person's image or likeness
  depicted in a Work;

  iv. rights protecting against unfair competition in regards to a Work,
  subject to the limitations in paragraph 4(a), below;

  v. rights protecting the extraction, dissemination, use and reuse of data in
  a Work;

  vi. database rights (such as those arising under Directive 96/9/EC of the
  European Parliament and of the Council of 11 March 1996 on the legal
  protection of databases, and under any national implementation thereof,
  including any amended or successor version of such directive); and

  vii. other similar, equivalent or corresponding rights throughout the world
  based on applicable law or treaty, and any national implementations thereof.

2. Waiver. To the greatest extent permitted by, but not in contravention of,
applicable law, Affirmer hereby overtly, fully, permanently, irrevocably and
unconditionally waives, abandons, and surrenders all of Affirmer's Copyright
and Related Rights and associated claims and causes of action, whether now
known or unknown (including existing as well as future claims and causes of
action), in the Work (i) in all territories worldwide, (ii) for the maximum
duration provided by applicable law or treaty (including future time
extensions), (iii) in any current or future medium and for any number of
copies, and (iv) for any purpose whatsoever, including without limitation
commercial, advertising or promotional purposes (the "Waiver"). Affirmer makes
the Waiver for the benefit of each member of the public at large and to the
detriment of Affirmer's heirs and successors, fully intending that such Waiver
shall not be subject to revocation, rescission, cancellation, termination, or
any other legal or equitable action to disrupt the quiet enjoyment of the Work
by the public as contemplated by Affirmer's express Statement of Purpose.

3. Public License Fallback. Should any part of the Waiver for any reason be
judged legally invalid or ineffective under applicable law, then the Waiver
shall be preserved to the maximum extent permitted taking into account
Affirmer's express Statement of Purpose. In addition, to the extent the Waiver
is so judged Affirmer hereby grants to each affected person a royalty-free,
non transferable, non sublicensable, non exclusive, irrevocable and
unconditional license to exercise Affirmer's Copyright and Related Rights in
the Work (i) in all territories worldwide, (ii) for the maximum duration
provided by applicable law or treaty (including future time extensions), (iii)
in any current or future medium and for any number of copies, and (iv) for any
purpose whatsoever, including without limitation commercial, advertising or
promotional purposes (the "License"). The License shall be deemed effective as
of the date CC0 was applied by Affirmer to the Work. Should any part of the
License for any reason be judged legally invalid or ineffective under
applicable law, such partial invalidity or ineffectiveness shall not
invalidate the remainder of the License, and in such case Affirmer hereby
affirms that he or she will not (i) exercise any of his or her remaining
Copyright and Related Rights in the Work or (ii) assert any associated claims
and causes of action with respect to the Work, in either case contrary to
Affirmer's express Statement of Purpose.

4. Limitations and Disclaimers.

  a. No trademark or patent rights held by Affirmer are waived, abandoned,
  surrendered, licensed or otherwise affected by this document.

  b. Affirmer offers the Work as-is and makes no representations or warranties
  of any kind concerning the Work, express, implied, statutory or otherwise,
  including without limitation warranties of title, merchantability, fitness
  for a particular purpose, non infringement, or the absence of latent or
  other defects, accuracy, or the present or absence of errors, whether or not
  discoverable, all to the greatest extent permissible under applicable law.

  c. Affirmer disclaims responsibility for clearing rights of other persons
  that may apply to the Work or any use thereof, including without limitation
  any person's Copyright and Related Rights in the Work. Further, Affirmer
  disclaims responsibility for obtaining any necessary consents, permissions
  or other rights required for any use of the Work.

  d. Affirmer understands and acknowledges that Creative Commons is not a
  party to this document and has no duty or obligation with respect to this
  CC0 or use of the Work.

For more information, please see
http://creativecommons.org/publicdomain/zero/1.0/
```

### 5.9 個別著作権表記・付随 NOTICE

#### `cookie-es` 派生元著作権表記（MIT License）

```text
Cookie-es copyright (c) Pooya Parsa <pooya@pi0.io>

Cookie parsing based on https://github.com/jshttp/cookie
Copyright (c) 2012-2014 Roman Shtylman <shtylman@gmail.com>
Copyright (c) 2015 Douglas Christopher Wilson <doug@somethingdoug.com>

Set-Cookie parsing based on https://github.com/nfriedly/set-cookie-parser
Copyright (c) 2015 Nathan Friedly <nathan@nfriedly.com> (http://nfriedly.com/)
```

#### `qrcode.react` 同梱 `QR Code Generator`（MIT License）

```text
This product bundles QR Code Generator, which is available under a "MIT" license.
Copyright (c) Project Nayuki.
SPDX-License-Identifier: MIT
```

#### `pdfjs-dist` 付随著作権表記（`cmaps/`・`standard_fonts/LICENSE_FOXIT`・`wasm/`）

```text
--- pdfjs-dist/cmaps/LICENSE (BSD-3-Clause) ---
Copyright 1990-2009 Adobe Systems Incorporated. All rights reserved.

--- pdfjs-dist/standard_fonts/LICENSE_FOXIT (BSD-3-Clause) ---
Copyright 2014 PDFium Authors. All rights reserved.

--- pdfjs-dist/wasm/LICENSE_JBIG2 (BSD-3-Clause / Apache-2.0) ---
Copyright 2014 The PDFium Authors

--- pdfjs-dist/wasm/LICENSE_PDFJS_JBIG2 (Apache-2.0) ---
Copyright 2026 Mozilla Foundation

--- pdfjs-dist/wasm/LICENSE_OPENJPEG (BSD-2-Clause) ---
Copyright (c) 2002-2014, Universite catholique de Louvain (UCL), Belgium
Copyright (c) 2002-2014, Professor Benoit Macq
Copyright (c) 2003-2014, Antonin Descampe
Copyright (c) 2003-2009, Francois-Olivier Devaux
Copyright (c) 2005, Herve Drolon, FreeImage Team
Copyright (c) 2002-2003, Yannick Verschueren
Copyright (c) 2001-2003, David Janssens
Copyright (c) 2011-2012, Centre National d'Etudes Spatiales (CNES), France
Copyright (c) 2012, CS Systemes d'Information, France
All rights reserved.

--- pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG (BSD-2-Clause) ---
Copyright (c) 2024, Mozilla Foundation

--- pdfjs-dist/wasm/LICENSE_QCMS (MIT) ---
Copyright (C) 2009-2024 Mozilla Corporation
Copyright (C) 1998-2007 Marti Maria

--- pdfjs-dist/wasm/LICENSE_PDFJS_QCMS (MIT) ---
MIT License (Mozilla Foundation)

--- pdfjs-dist/wasm/LICENSE_QUICKJS (MIT) ---
QuickJS Javascript Engine
Copyright (c) 2017-2021 Fabrice Bellard
Copyright (c) 2017-2021 Charlie Gordon

--- pdfjs-dist/wasm/LICENSE_PDFJS_QUICKJS (MIT) ---
Copyright (c) 2026 Mozilla Foundation
```

#### `pdfjs-dist/standard_fonts/LICENSE_LIBERATION`（Red Hat Liberation Font Software License Agreement / GNU General Public License, Version 2 with Font Exception）

```text
LICENSE AGREEMENT AND LIMITED PRODUCT WARRANTY
LIBERATION FONT SOFTWARE

This agreement governs the use of the Software and any updates to the Software, regardless of the delivery mechanism. Subject to the following terms, Red Hat, Inc. ("Red Hat") grants to the user ("Client") a license to this work pursuant to the GNU General Public License v.2 with the exceptions set forth below and such other terms as are set forth in this End User License Agreement.

 1. The Software and License Exception. LIBERATION font software  (the "Software") consists of TrueType-OpenType formatted font software for rendering LIBERATION typefaces in sans-serif, serif, and monospaced character styles. You are licensed to use, modify, copy, and distribute the Software pursuant to the GNU General Public License v.2 with the following exceptions:

  (a) As a special exception, if you create a document which uses this font, and embed this font or unaltered portions of this font into the document, this font does not by itself cause the resulting document to be covered by the GNU General Public License. This exception does not however invalidate any other reasons why the document might be covered by the GNU General Public License. If you modify this font, you may extend this exception to your version of the font, but you are not obligated to do so. If you do not wish to do so, delete this exception statement from your version.

  (b) As a further exception, any distribution of the object code of the Software in a physical product must provide you the right to access and modify the source code for the Software and to reinstall that modified version of the Software in object code form on the same physical product on which you received it.

 2. Intellectual Property Rights. The Software and each of its components, including the source code, documentation, appearance, structure and organization are owned by Red Hat and others and are protected under copyright and other laws. Title to the Software and any component, or to any copy, modification, or merged portion shall remain with the aforementioned, subject to the applicable license. The "LIBERATION" trademark is a trademark of Red Hat, Inc. in the U.S. and other countries. This agreement does not permit Client to distribute modified versions of the Software using Red Hat's trademarks. If Client makes a redistribution of a modified version of the Software, then Client must modify the files names to remove any reference to the Red Hat trademarks and must not use the Red Hat trademarks in any way to reference or promote the modified Software.

 3. Limited Warranty. To the maximum extent permitted under applicable law, the Software is provided and licensed "as is" without warranty of any kind, expressed or implied, including the implied warranties of merchantability, non-infringement or fitness for a particular purpose. Red Hat does not warrant that the functions contained in the Software will meet Client's requirements or that the operation of the Software will be entirely error free or appear precisely as described in the accompanying documentation.

 4. Limitation of Remedies and Liability. To the maximum extent permitted under applicable law, Red Hat or any Red Hat authorized dealer will not be liable to Client for any incidental or consequential damages, including lost profits or lost savings arising out of the use or inability to use the Software, even if Red Hat or such dealer has been advised of the possibility of such damages.

 5. General. If any provision of this agreement is held to be unenforceable, that shall not affect the enforceability of the remaining provisions. This agreement shall be governed by the laws of the State of North Carolina and of the United States, without regard to any conflict of laws provisions, except that the United Nations Convention on the International Sale of Goods shall not apply.
Copyright © 2007-2011 Red Hat, Inc. All rights reserved. LIBERATION is a trademark of Red Hat, Inc.

------------------------------------------------------------------------------

The text of the GNU General Public License, version 2, referenced above:

		    GNU GENERAL PUBLIC LICENSE
		       Version 2, June 1991

 Copyright (C) 1989, 1991 Free Software Foundation, Inc.,
 51 Franklin Street, Fifth Floor, Boston, MA 02110-1301 USA
 Everyone is permitted to copy and distribute verbatim copies
 of this license document, but changing it is not allowed.

			    Preamble

  The licenses for most software are designed to take away your
freedom to share and change it.  By contrast, the GNU General Public
License is intended to guarantee your freedom to share and change free
software--to make sure the software is free for all its users.  This
General Public License applies to most of the Free Software
Foundation's software and to any other program whose authors commit to
using it.  (Some other Free Software Foundation software is covered by
the GNU Lesser General Public License instead.)  You can apply it to
your programs, too.

  When we speak of free software, we are referring to freedom, not
price.  Our General Public Licenses are designed to make sure that you
have the freedom to distribute copies of free software (and charge for
this service if you wish), that you receive source code or can get it
if you want it, that you can change the software or use pieces of it
in new free programs; and that you know you can do these things.

  To protect your rights, we need to make restrictions that forbid
anyone to deny you these rights or to ask you to surrender the rights.
These restrictions translate to certain responsibilities for you if
distribute copies of the software, or if you modify it.

  For example, if you distribute copies of such a program, whether
gratis or for a fee, you must give the recipients all the rights that
you have.  You must make sure that they, too, receive or can get the
source code.  And you must show them these terms so they know their
rights.

  We protect your rights with two steps: (1) copyright the software, and
(2) offer you this license which gives you legal permission to copy,
distribute and/or modify the software.

  Also, for each author's protection and ours, we want to make certain
that everyone understands that there is no warranty for this free
software.  If the software is modified by someone else and passed on, we
want its recipients to know that what they have is not the original, so
that any problems introduced by others will not reflect on the original
authors' reputations.

  Finally, any free program is threatened constantly by software
patents.  We wish to avoid the danger that redistributors of a free
program will individually obtain patent licenses, in effect making the
program proprietary.  To prevent this, we have made it clear that any
patent must be licensed for everyone's free use or not licensed at all.

  The precise terms and conditions for copying, distribution and
modification follow.

		    GNU GENERAL PUBLIC LICENSE
   TERMS AND CONDITIONS FOR COPYING, DISTRIBUTION AND MODIFICATION

  0. This License applies to any program or other work which contains
a notice placed by the copyright holder saying it may be distributed
under the terms of this General Public License.  The "Program", below,
refers to any such program or work, and a "work based on the Program"
means either the Program or any derivative work under copyright law:
that is to say, a work containing the Program or a portion of it,
either verbatim or with modifications and/or translated into another
language.  (Hereinafter, translation is included without limitation in
the term "modification".)  Each licensee is addressed as "you".

Activities other than copying, distribution and modification are not
covered by this License; they are outside its scope.  The act of
running the Program is not restricted, and the output from the Program
is covered only if its contents constitute a work based on the
Program (independent of having been made by running the Program).
Whether that is true depends on what the Program does.

  1. You may copy and distribute verbatim copies of the Program's
source code as you receive it, in any medium, provided that you
conspicuously and appropriately publish on each copy an appropriate
copyright notice and disclaimer of warranty; keep intact all the
notices that refer to this License and to the absence of any warranty;
and give any other recipients of the Program a copy of this License
along with the Program.

You may charge a fee for the physical act of transferring a copy, and
you may at your option offer warranty protection in exchange for a fee.

  2. You may modify your copy or copies of the Program or any portion
of it, thus forming a work based on the Program, and copy and
distribute such modifications or work under the terms of Section 1
above, provided that you also meet all of these conditions:

    a) You must cause the modified files to carry prominent notices
    stating that you changed the files and the date of any change.

    b) You must cause any work that you distribute or publish, that in
    whole or in part contains or is derived from the Program or any
    part thereof, to be licensed as a whole at no charge to all third
    parties under the terms of this License.

    c) If the modified program normally reads commands interactively
    when run, you must cause it, when started running for such
    interactive use in the most ordinary way, to print or display an
    announcement including an appropriate copyright notice and a
    notice that there is no warranty (or else, saying that you provide
    a warranty) and that users may redistribute the program under
    these conditions, and telling the user how to view a copy of this
    License.  (Exception: if the Program itself is interactive but
    does not normally print such an announcement, your work based on
    the Program is not required to print an announcement.)

These requirements apply to the modified work as a whole.  If
identifiable sections of that work are not derived from the Program,
and can be reasonably considered independent and separate works in
themselves, then this License, and its terms, do not apply to those
sections when you distribute them as separate works.  But when you
distribute the same sections as part of a whole which is a work based
on the Program, the distribution of the whole must be on the terms of
this License, whose permissions for other licensees extend to the
entire whole, and thus to each and every part regardless of who wrote it.

Thus, it is not the intent of this section to claim rights or contest
your rights to work written entirely by you; rather, the intent is to
exercise the right to control the distribution of derivative or
collective works based on the Program.

In addition, mere aggregation of another work not based on the Program
with the Program (or with a work based on the Program) on a volume of
a storage or distribution medium does not bring the other work under
the scope of this License.

  3. You may copy and distribute the Program (or a work based on it,
under Section 2) in object code or executable form under the terms of
Sections 1 and 2 above provided that you also do one of the following:

    a) Accompany it with the complete corresponding machine-readable
    source code, which must be distributed under the terms of Sections
    1 and 2 above on a medium customarily used for software interchange; or,

    b) Accompany it with a written offer, valid for at least three
    years, to give any third party, for a charge no more than your
    cost of physically performing source distribution, a complete
    machine-readable copy of the corresponding source code, to be
    distributed under the terms of Sections 1 and 2 above on a medium
    customarily used for software interchange; or,

    c) Accompany it with the information you received as to the offer
    to distribute corresponding source code.  (This alternative is
    allowed only for noncommercial distribution and only if you
    received the program in object code or executable form with such
    an offer, in accord with Subsection b above.)

The source code for a work means the preferred form of the work for
making modifications to it.  For an executable work, complete source
code means all the source code for all modules it contains, plus any
associated interface definition files, plus the scripts used to
control compilation and installation of the executable.  However, as a
special exception, the source code distributed need not include
anything that is normally distributed (in either source or binary
form) with the major components (compiler, kernel, and so on) of the
operating system on which the executable runs, unless that component
itself accompanies the executable.

If distribution of executable or object code is made by offering
access to copy from a designated place, then offering equivalent
access to copy the source code from the same place counts as
distribution of the source code, even though third parties are not
compelled to copy the source along with the object code.

  4. You may not copy, modify, sublicense, or distribute the Program
except as expressly provided under this License.  Any attempt
otherwise to copy, modify, sublicense, or distribute the Program is
void, and will automatically terminate your rights under this License.
However, parties who have received copies, or rights, from you under
this License will not have their licenses terminated so long as such
parties remain in full compliance.

  5. You are not required to accept this License, since you have not
signed it.  However, nothing else grants you permission to modify or
distribute the Program or its derivative works.  These actions are
prohibited by law if you do not accept this License.  Therefore, by
modifying or distributing the Program (or any work based on the
Program), you indicate your acceptance of this License to do so, and
all its terms and conditions for copying, distributing or modifying
the Program or works based on it.

  6. Each time you redistribute the Program (or any work based on the
Program), the recipient automatically receives a license from the
original licensor to copy, distribute or modify the Program subject to
these terms and conditions.  You may not impose any further
restrictions on the recipients' exercise of the rights granted herein.
You are not responsible for enforcing compliance by third parties to
this License.

  7. If, as a consequence of a court judgment or allegation of patent
infringement or for any other reason (not limited to patent issues),
conditions are imposed on you (whether by court order, agreement or
otherwise) that contradict the conditions of this License, they do not
excuse you from the conditions of this License.  If you cannot
distribute so as to satisfy simultaneously your obligations under this
License and any other pertinent obligations, then as a consequence you
may not distribute the Program at all.  For example, if a patent
license would not permit royalty-free redistribution of the Program by
all those who receive copies directly or indirectly through you, then
the only way you could satisfy both it and this License would be to
refrain entirely from distribution of the Program.

If any portion of this section is held invalid or unenforceable under
any particular circumstance, the balance of the section is intended to
apply and the section as a whole is intended to apply in other
circumstances.

It is not the purpose of this section to induce you to infringe any
patents or other property right claims or to contest validity of any
such claims; this section has the sole purpose of protecting the
integrity of the free software distribution system, which is
implemented by public license practices.  Many people have made
generous contributions to the wide range of software distributed
through that system in reliance on consistent application of that
system; it is up to the author/donor to decide if he or she is willing
to distribute software through any other system and a licensee cannot
impose that choice.

This section is intended to make thoroughly clear what is believed to
be a consequence of the rest of this License.

  8. If the distribution and/or use of the Program is restricted in
certain countries either by patents or by copyrighted interfaces, the
original copyright holder who places the Program under this License
may add an explicit geographical distribution limitation excluding
those countries, so that distribution is permitted only in or among
countries not thus excluded.  In such case, this License incorporates
the limitation as if written in the body of this License.

  9. The Free Software Foundation may publish revised and/or new versions
of the General Public License from time to time.  Such new versions will
be similar in spirit to the present version, but may differ in detail to
address new problems or concerns.

Each version is given a distinguishing version number.  If the Program
specifies a version number of this License which applies to it and "any
later version", you have the option of following the terms and conditions
either of that version or of any later version published by the Free
Software Foundation.  If the Program does not specify a version number of
this License, you may choose any version ever published by the Free
Software Foundation.

  10. If you wish to incorporate parts of the Program into other free
programs whose distribution conditions are different, write to the author
to ask for permission.  For software which is copyrighted by the Free
Software Foundation, write to the Free Software Foundation; we sometimes
make exceptions for this.  Our decision will be guided by the two goals
of preserving the free status of all derivatives of our free software and
of promoting the sharing and reuse of software generally.

			    NO WARRANTY

  11. BECAUSE THE PROGRAM IS LICENSED FREE OF CHARGE, THERE IS NO WARRANTY
FOR THE PROGRAM, TO THE EXTENT PERMITTED BY APPLICABLE LAW.  EXCEPT WHEN
OTHERWISE STATED IN WRITING THE COPYRIGHT HOLDERS AND/OR OTHER PARTIES
PROVIDE THE PROGRAM "AS IS" WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESSED
OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.  THE ENTIRE RISK AS
TO THE QUALITY AND PERFORMANCE OF THE PROGRAM IS WITH YOU.  SHOULD THE
PROGRAM PROVE DEFECTIVE, YOU ASSUME THE COST OF ALL NECESSARY SERVICING,
REPAIR OR CORRECTION.

  12. IN NO EVENT UNLESS REQUIRED BY APPLICABLE LAW OR AGREED TO IN WRITING
WILL ANY COPYRIGHT HOLDER, OR ANY OTHER PARTY WHO MAY MODIFY AND/OR
REDISTRIBUTE THE PROGRAM AS PERMITTED ABOVE, BE LIABLE TO YOU FOR DAMAGES,
INCLUDING ANY GENERAL, SPECIAL, INCIDENTAL OR CONSEQUENTIAL DAMAGES ARISING
OUT OF THE USE OR INABILITY TO USE THE PROGRAM (INCLUDING BUT NOT LIMITED
TO LOSS OF DATA OR DATA BEING RENDERED INACCURATE OR LOSSES SUSTAINED BY
YOU OR THIRD PARTIES OR A FAILURE OF THE PROGRAM TO OPERATE WITH ANY OTHER
PROGRAMS), EVEN IF SUCH HOLDER OR OTHER PARTY HAS BEEN ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.

		     END OF TERMS AND CONDITIONS
```

---

## 6. 商標・ブランドロゴに関する注記

本リポジトリおよび本書に記載されている会社名、製品名、サービス名、フォント名、およびロゴ（Cloudflare、Cloudflare Workers、Google、Gemma、Noto、LY Corporation、LINE Seed、Adobe、Mozilla、PDF.js、Red Hat、Liberation、React、Meta、TypeScript、Microsoft、Tailwind CSS 等を含みますがこれらに限定されません）は、それぞれの権利者の商標または登録商標です。本プロジェクトにおけるこれらの記載は、使用技術・フォント・モデルの帰属を明示する目的によるものであり、各商標権者による提携、承認、または推奨を意味するものではありません。
