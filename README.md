## PQ Bamboo

## Install

```bash
bun add @pandaqi/pq-bamboo
```

```js
import "@pandaqi/pq-bamboo/auto"; // initializes every .pq-bamboo block on the page
import { Lexer, Parser } from "@pandaqi/pq-bamboo"; // or use the language directly
```

The standalone IIFE at `dist/pq-bamboo.global.js` is for a plain `<script>` tag and exposes
`globalThis.PQ_BAMBOO`. The `worker` entry (`@pandaqi/pq-bamboo/worker`) is the parser half to load
in a Web Worker.

Bamboo was made to introduce people to programming. It has a limited set of features and is built to run tutorial-sized programs, not serious ones.

The language aims to read like simple English at all times.

* **Each line is one statement.** (Empty lines are just ignored)
* **Everything uses _words_ as operators.** (Symbols are supported too, though.)
* **Grouping happens with spacing/indentation.** (Similar to Python.)
* **It tries to be very dynamic, yet opinionated.** (It coerces data types, allows shenanigans, but makes it unlikely you actually do that.)
* **It aims to be incredibly consistent.** Almost all statements use this structure: `keyword value (keyword value)`.

All of these were more important than performance or power, because the language was always meant as a great _teaching tool_!

## Why?

I built this for my tutorials on [Pandaqi Tutorials](https://pandaqi.com/tutorials/programming/learn-to-code). 

Here's what Bamboo looks like on my website.

![Visual of a highlighted Bamboo code block](docs/pq-bamboo-header.webp)

The parser is, therefore, **three things in one**:

* **An interpreter**
* **An executer**
* **A syntax highlighter**

All of that on the spot, on every keystroke. It used to be slow enough to feel that; a few hundred lines now parse in a few milliseconds, which is plenty for teaching material.

This project has two parts:

* A JavaScript library to edit, parse and highlight this on a webpage
* The actual language syntax and grammar.

Having created this language, though, I know have a much better understanding of how to do it _well_. So I might build on this language and create a proper (fast, robust) parser in the future.

## Getting Started

How to add this framework to your own website / teaching tool?

### Load files

```js
import "@pandaqi/pq-bamboo/auto"; // finds and initializes every .pq-bamboo block on the page
```

### Styles

`dist/styles.css` is the complete stylesheet: link it and the code blocks look right.

```html
<link rel="stylesheet" href="node_modules/@pandaqi/pq-bamboo/dist/styles.css">
```

If you use sass, `dist/sass/_bamboo.scss` is the same stylesheet as a partial you can compile into
your own bundle. It carries its own colours, so it needs nothing from your theme.

The Web Worker entry is `@pandaqi/pq-bamboo/worker`. Build it with your bundler and point the library
at the result through `window.PQ_BAMBOO_WORKER_URL` (read by `Config.getWorkerURL()`), or set
`Config.workerURL` to your own path.

A plain `<script>` tag also works: `dist/pq-bamboo.global.js` sets `globalThis.PQ_BAMBOO`.

The Hugo shortcode in `dist/hugo/_shortcodes` is **optional**: it is just a faster way to get started if you use
the Hugo website generator.

### Create code blocks

Any element with the class `pq-bamboo` is converted to a code block automatically. 

All code blocks on a page are collected in `PQ_BAMBOO.codeBlocks` (an array). 

You can also create code blocks manually instead with this snippet:

```
const newBlock = new PQ_BAMBOO.CodeBlock(someNode);
```

Once created, you have an empty textarea in which to type. On change, it parses the result, highlights it, _and_ executes to give you the result.

### Alternative: Direct Usage

Of course, you can also put the TypeScript source directly into your project and only import what you need.

And you can use `dist/sass/_bamboo.scss`, modify it, and compile it yourself.

## Documentation

Check the [Documentation](DOCS.md) about syntax, the Bamboo grammar, and more information.

## Roadmap

Check the [Roadmap](ROADMAP.md) for any outstanding to-dos.
