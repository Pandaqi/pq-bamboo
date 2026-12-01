// Benchmarks the parser + interpreter against a few representative programs.
//
//   bun run build && bun run bench
//
// The number that matters is "parse" for a page with a code block: it runs on every keystroke.
// "run" is the interpreter, which runs once per block.
import { Lexer } from "../dist/index.js";

const config = {
    disabled: [],
    fb: { log: true, result: true, value: true, keyword: true }
};

const programLines = (n) =>
{
    const lines = [];
    for(let i = 0; i < n; i++)
    {
        const kind = i % 5;
        if(kind == 0) { lines.push(`put ${i} into a${i}`); }
        else if(kind == 1) { lines.push(`change a${i - 1} by 2`); }
        else if(kind == 2) { lines.push(`say "line ${i}: " + a${i - 2}`); }
        else if(kind == 3) { lines.push(`if a${i - 3} above 3`); lines.push(` say "big"`); }
        else { lines.push(`put a${i - 4} * 2 into b${i}`); }
    }
    return lines.join("\n");
};

const programs = {
    "loop + if + bag": `
bag names holds
    "A"
    "B"
    "C"
search names
    say bamboo value
    say bamboo iterator

bag scores holds
    alpha means 3
    beta means 9
say scores's size
say scores's alpha
`,
    "machines + strings": `
machine adder wants a and b
    a + b

machine shout wants text
    uppercase text

put 5 into x
repeat 3 times
    change x by (give x and 1 to adder)
    say (give "value: " to shout) + x

say "done: " + x
`,
    "synthetic 200 lines": programLines(200),
    "synthetic 1000 lines": programLines(1000)
};

// `say` writes to console.log on purpose; a benchmark does not want that output.
const realLog = console.log;
const mute = () => { console.log = () => {}; };
const unmute = () => { console.log = realLog; };

const time = (fn, reps) =>
{
    const start = performance.now();
    for(let i = 0; i < reps; i++) { fn(); }
    return (performance.now() - start) / reps;
};

let failures = 0;
for(const [name, code] of Object.entries(programs))
{
    const reps = name.includes("1000") ? 3 : 12;

    let tree = null;
    mute();
    const parseMs = time(() =>
    {
        const lexer = new Lexer(config);
        tree = lexer.parse(code);
        if(!tree) { failures++; throw new Error("parse failed: " + name); }
    }, reps);

    const runMs = time(() =>
    {
        const lexer = new Lexer(config);
        lexer.parse(code).toResult();
    }, reps);
    unmute();

    console.log(`${name.padEnd(22)} parse ${parseMs.toFixed(2).padStart(7)} ms   parse+run ${runMs.toFixed(2).padStart(7)} ms   (${reps} reps)`);
}

if(failures) { console.log("failures:", failures); process.exit(1); }
