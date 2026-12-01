# PQ Bamboo

A tiny programming language that runs in the browser, plus the code editor that goes with it. You type code in a textarea, it parses and executes that code on every change, and it highlights the result.

I built it to teach programming. Ordinary languages come with a lot of ceremony before anything happens: installing things, importing things, understanding what a `console` is. Bamboo removes all of that. You type `say "hello"` and it says hello.

![The grammar of Bamboo, in one picture](/bamboo-grammar.webp)

It is deliberately naive. Every keystroke re-parses and re-runs the whole program in a Web Worker, which is fine for a few dozen lines and will fall over on anything long. That is the trade: it is small, readable, and immediate.

## Start here

- [Getting started](/guide/getting-started) — a working code block on a page.
- [On a page](/guide/on-a-page) — the markup, the worker, and the options.
- [The language](/language/basics) — values, variables, conditions, loops, bags, machines.
- [API](/reference/api) — the parser, lexer and highlighter on their own.

## Where it came from

[My own coding language](https://pandaqi.com/blog/news-and-updates/2023/bamboo-my-own-coding-language/) on the Pandaqi blog is a long diary about building it, including the parts that went wrong.
