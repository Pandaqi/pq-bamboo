# API

```js
import { CodeBlock, Config, Lexer, Parser, SyntaxHighlighter } from "@pandaqi/pq-bamboo";
```

## CodeBlock

One editor on the page. Constructed by the auto entry for every `.pq-bamboo`, or by you:

```js
new CodeBlock(node)
```

| Method | |
| --- | --- |
| `isFolded()` / `unfold()` | The fold state. |
| `onInput()` | Parse and run the current code. |
| `getConfig()` | The feedback settings as an object. |
| `setConfigInputs()` | Push those settings back into the checkboxes. |

The fields are public too: `node`, `codeInput`, `parseResult`, `feedback`, `thread` (the worker).

## Lexer

Turns source text into a tree.

```js
const lexer = new Lexer(config);
const tree = lexer.parse(code);
if (lexer.isInvalid(tree)) { /* syntax error */ }
```

`tree.getFeedback()` returns the parser's notes, `tree.toResult()` runs it, and `tree.toString()` gives the highlighted markup.

## Parser

The grammar itself: it knows the keywords, the operators and how a statement is built. You rarely construct one directly; the lexer creates it.

## SyntaxHighlighter

Turns a source string into HTML with the right classes. Used by the editor and available on its own if you want Bamboo highlighting in your own widget.

## Config

A single shared object. [Configuration](/reference/config) lists everything.

## The worker

`@pandaqi/pq-bamboo/worker` is a module with no exports. Importing it inside a Web Worker makes that worker listen for messages:

```js
// in the page
worker.postMessage(JSON.stringify({ code, config }));

// from the worker
{ result, feedback, text }
```

The worker needs the same version of the package as the page. That is the reason it lives in the package instead of being a hand-written shim.

## Entries

| Import | |
| --- | --- |
| `@pandaqi/pq-bamboo` | The classes, no side effects. |
| `@pandaqi/pq-bamboo/auto` | The classes plus "initialize every `.pq-bamboo`". |
| `@pandaqi/pq-bamboo/global` | `globalThis.PQ_BAMBOO` and the same initialization. |
| `@pandaqi/pq-bamboo/worker` | The worker half. |
| `@pandaqi/pq-bamboo/styles.css` | The stylesheet. |
| `@pandaqi/pq-bamboo/sass/_bamboo.scss` | The same stylesheet as a sass partial. |
