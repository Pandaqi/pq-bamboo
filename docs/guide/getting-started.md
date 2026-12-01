# Getting started

## Install

```bash
bun add @pandaqi/pq-bamboo
```

## The markup

A code block is a figure with a textarea inside:

```html
<figure class="pq-bamboo">
    <div class="code-block">
        <textarea class="code-block-input">say "hello"</textarea>
    </div>
</figure>
```

Then import the auto entry once:

```js
import "@pandaqi/pq-bamboo/auto";
```

That finds every `.pq-bamboo` on the page and turns it into a live editor. The editor adds the output panel, the feedback, the settings button and the fold button itself.

## The worker

Bamboo runs the code in a Web Worker, so a slow program cannot freeze the page. The library needs a URL to that worker:

```js
import { Config } from "@pandaqi/pq-bamboo";

Config.workerURL = "/js/pq-bamboo.worker.js";
```

Build that file from `@pandaqi/pq-bamboo/worker` with your bundler:

```js
// worker-entry.js
import "@pandaqi/pq-bamboo/worker";
```

```js
// build step, Vite
import workerURL from "./worker-entry.js?worker&url";
Config.workerURL = workerURL;
```

The default is `/pq-bamboo.worker.js`, so if you copy a built worker there, you don't have to configure anything. The worker and the page must come from the same package version: they exchange `{ code, config }` and `{ result, feedback, text }` JSON, and nothing else.

## Styles

```html
<link rel="stylesheet" href="/node_modules/@pandaqi/pq-bamboo/dist/styles.css">
```

or compile `dist/sass/_bamboo.scss` into your own stylesheet. The block brings its own colours (a dark editor), so it does not follow a light/dark theme.

## Without a bundler

```html
<link rel="stylesheet" href="https://unpkg.com/@pandaqi/pq-bamboo/dist/styles.css">
<script src="https://unpkg.com/@pandaqi/pq-bamboo/dist/pq-bamboo.global.js"></script>
```

The standalone build exposes `globalThis.PQ_BAMBOO` and initializes every block. You still need the worker file on your server; the bundle does not include it.

## A block by hand

```js
import { CodeBlock } from "@pandaqi/pq-bamboo";

const block = new CodeBlock(document.querySelector("#my-block"));
```

`CodeBlock` expects the textarea markup above. If it is missing pieces, it builds them itself, so a bare `.pq-bamboo` element works too.
