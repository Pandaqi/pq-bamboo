# Configuration

One shared object, set before the first block is created.

```js
import { Config } from "@pandaqi/pq-bamboo";

Config.workerURL = "/js/pq-bamboo.worker.js";
Config.maxLoopCount = 50;
Config.tabSize = 4;
```

| Setting | Default | |
| --- | --- | --- |
| `workerURL` | `"/pq-bamboo.worker.js"` | Where the worker lives. |
| `getWorkerURL()` | | Returns `window.PQ_BAMBOO_WORKER_URL` if the page set it, otherwise `workerURL`. |
| `maxLoopCount` | `100000` | Hard cap on loop iterations, for every kind of loop. |
| `defaultLoopCount` | `20` | How often a `repeat` without a count runs before giving up. |
| `maxCallDepth` | `200` | How deep machines may call each other before an endless recursion is stopped. |
| `maxFeedback` | `500` | How many lines of output the worker shows before shortening it. |
| `tabCharacter` | a non-breaking space | What a tab is replaced with in the editor. |
| `tabSize` | `2` | Indentation size. |
| `builtinGlobals` | | The `bamboo ...` values the language provides. |
| `builtinFunctions` | | The functions the language provides (`round`, `uppercase`, ...). |
| `keywords` | | The keywords the parser knows. |
| `operators` | | The operator table, symbol and word. |

## The worker URL

The Hugo template can inject `window.PQ_BAMBOO_WORKER_URL` when it builds the worker, which is how a fingerprinted filename keeps working. If you do not have that, set `Config.workerURL` yourself.

## Extending the language

`builtinGlobals` and `builtinFunctions` are plain arrays, and `operators` is an object of `{ name: Operator }`. Adding to them is how the language grew: `bamboo random` and `abs` are entries in those tables, not special cases in the parser.

That also means you can add your own:

```js
Config.builtinFunctions.push("shout");
```

The parser will now accept `shout x` as a call, but you still have to implement what it does. The tables tell the grammar what is legal; they do not execute anything.

## Limits

There is no plugin system and no way to change the syntax itself: the grammar is fixed in the parser. Renaming keywords means editing the package.
