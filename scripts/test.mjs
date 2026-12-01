// Tests for the Bamboo parser, interpreter and its built-ins.
//
//   bun run build && bun run test
//
// Every case parses a program, runs it, and checks what `say` printed (and the final value where that
// matters). A parse that should fail is written as `fails(...)`.
import assert from "node:assert";
import { Lexer } from "../dist/index.js";

const config = { disabled: [], fb: { log: true, result: true, value: true, keyword: true } };

const run = (code) =>
{
    const lexer = new Lexer(config);
    const tree = lexer.parse(code);

    const logs = [];
    const realLog = console.log;
    console.log = (value) => { logs.push(String(value)); };
    let result = null;
    try { result = tree ? tree.toResult() : null; }
    finally { console.log = realLog; }

    const raw = (result && typeof result == "object" && typeof result.toResult == "function") ? result.toResult() : result;
    return { ok: !!tree, logs, result: raw };
};

let passed = 0;
const failures = [];

const check = (name, fn) =>
{
    try { fn(); passed++; }
    catch (err) { failures.push(name + ": " + err.message); }
};

const equals = (name, code, expectedLogs, expectedResult = undefined) => check(name, () =>
{
    const out = run(code);
    assert.equal(out.ok, true, "should parse");
    assert.deepEqual(out.logs, expectedLogs);
    if(expectedResult !== undefined) { assert.deepEqual(out.result, expectedResult); }
});

const fails = (name, code) => check(name, () =>
{
    const out = run(code);
    assert.equal(out.ok, false, "should not parse");
});

// --- literals and arithmetic ---
equals("arithmetic precedence", `say 2 + 3 * 4`, ["14"]);
equals("grouping", `say (2 + 3) * 4`, ["20"]);
equals("exponent", `say 2 ^ 3`, ["8"]);
equals("modulo", `say 7 mod 3`, ["1"]);
equals("division", `say 9 divide 3`, ["3"]);
equals("negative number", `say 0 - 3`, ["-3"]);
equals("decimal", `say 1.5 + 1.5`, ["3"]);
equals("word operators", `say 2 plus 3 times 4`, ["14"]);

// --- strings ---
equals("string concat", `say "a" + "b"`, ["ab"]);
equals("string concat mixed", `say 5 + "x"`, ["5x"]);
equals("string repeat", `say "x" * 3`, ["xxx"]);
equals("string size", `say "hello"'s size`, ["5"]);
equals("string character", `say "hello"'s 1`, ["e"]);
equals("string search", `say "hello"'s "ll"`, ["2"]);
equals("uppercase", `say uppercase "hi"`, ["HI"]);
equals("lowercase", `say lowercase "HI"`, ["hi"]);
equals("replace", `say replace "b" with "X" in "abc"`, ["aXc"]);
equals("select", `say select 1 to 3 from "abcdef"`, ["bc"]);
equals("string as number", `say number "42"`, ["42"]);
equals("number as string", `say string 42`, ["42"]);

// --- booleans and conditions ---
equals("equality", `say 5 is 5`, ["true"]);
equals("not equal via not", `say not (5 is 6)`, ["true"]);
equals("above", `say 5 above 2`, ["true"]);
equals("below", `say 5 below 2`, ["false"]);
equals("both", `say both (5 is 5) and (3 above 2)`, ["true"]);
equals("either", `say either (5 is 6) or (3 above 2)`, ["true"]);
equals("if true", `if 5 is 5\n    say "yes"`, ["yes"]);
equals("if false", `if 5 is 6\n    say "yes"`, []);
equals("nested if", `if 5 is 5\n    if 3 is 3\n        say "both"`, ["both"]);
equals("condition on bamboo value", `repeat 2 times\n    if bamboo iterator is 2\n        stop\n    say "go"`, ["go", "go"]);

// --- variables ---
equals("put into", `put 5 into x\nsay x`, ["5"]);
equals("now means", `now x means 7\nsay x`, ["7"]);
equals("set to", `set x to 3\nsay x`, ["3"]);
equals("make", `make x 4\nsay x`, ["4"]);
equals("change by", `put 5 into x\nchange x by 2\nsay x`, ["7"]);
equals("update by", `put 5 into x\nupdate x by 2\nsay x`, ["7"]);
equals("change strings", `put "a" into x\nchange x by "b"\nsay x`, ["ab"]);
equals("delete reports the missing name", `put 1 into x\ndelete x\nsay x`, ["Name **x** doesn't exist in memory!"]);

// --- loops ---
equals("repeat times", `repeat 3 times\n    say "x"`, ["x", "x", "x"]);
equals("iterator", `repeat 3 times\n    say bamboo iterator`, ["0", "1", "2"]);
equals("stop", `repeat 10 times\n    if bamboo iterator is 2\n        stop\n    say bamboo iterator`, ["0", "1"]);
equals("skip", `repeat 4 times\n    if bamboo iterator is 1\n        skip\n    say bamboo iterator`, ["0", "2", "3"]);
equals("skip two", `repeat 5 times\n    if bamboo iterator is 1\n        skip 2\n    say bamboo iterator`, ["0", "3", "4"]);
equals("repeat range", `repeat 1 to 3\n    say bamboo value`, ["1", "2", "3"]);
equals("repeat range counts", `repeat 1 to 3\n    say bamboo iterator`, ["0", "1", "2"]);
equals("repeat zero times does nothing", `repeat 0 times\n    say "once"`, []);
equals("counted loop is not capped at 20", `repeat 30 times\n    say "x"`, Array(30).fill("x"));
equals("bare repeat has its own cap", `repeat\n    say "x"`, Array(20).fill("x"));
equals("range loop stops at its end", `repeat 3 to 3\n    say bamboo value`, ["3"]);

equals("nested if keeps the iterator", `repeat 3 times\n    if 5 is 5\n        say "inner"\n    say bamboo iterator`, ["inner", "0", "inner", "1", "inner", "2"]);
equals("nested if keeps the bag value", `bag colours holds\n    "red"\n    "green"\nsearch colours\n    if 5 is 5\n        say "x"\n    say bamboo value`, ["x", "red", "x", "green"]);
equals("machine call keeps the iterator", `machine m\n    1\nrepeat 3 times\n    say use m\n    say bamboo iterator`, ["1", "0", "1", "1", "1", "2"]);
equals("skip leaves the rest of its block behind", `repeat 3 times\n    if bamboo iterator is 1\n        skip\n        say "after skip"\n    say bamboo iterator`, ["0", "2"]);
equals("big range is generated lazily", `repeat 1 to 100000000\n    say bamboo value\n    stop`, ["1"]);

// --- bags ---
equals("empty bag", `bag b\nsay b's size`, ["0"]);
equals("numbered bag", `bag b holds\n    1\n    2\nsay b's size`, ["2"]);
equals("bag index", `bag b holds\n    "a"\n    "b"\nsay b's 0`, ["a"]);
equals("named bag", `bag b holds\n    x means 3\nsay b's x`, ["3"]);
equals("bag push", `bag b holds\n    1\nadd 2 to b\nsay b's 1`, ["2"]);
equals("bag pop", `bag b holds\n    1\n    2\ntake out of b\nsay b's size`, ["1"]);
equals("bag pop by key", `bag b holds\n    x means 1\n    y means 2\ntake x out of b\nsay b's size`, ["1"]);
equals("bag labels", `bag b holds\n    x means 1\nsay b's labels`, ["[0 => x]"]);
equals("bag inside a bag", `bag inner holds\n    1\nbag outer holds\n    x means inner\nsay (outer's x)'s size`, ["1"]);
equals("add to a non-bag is an error", `now x means 5\nadd 1 to x`, [], "Can't add to **x**: it is not a bag");
equals("take from a non-bag is an error", `now x means 5\ntake out of x`, [], "Can't take from **x**: it is not a bag");
equals("search", `bag b holds\n    "a"\n    "b"\nsearch b\n    say bamboo value`, ["a", "b"]);
equals("search iterator", `bag b holds\n    "a"\n    "b"\nsearch b\n    say bamboo iterator`, ["0", "1"]);

// --- machines ---
equals("machine without params", `machine hello\n    say "hi"\nuse hello`, ["hi"]);
equals("machine with params", `machine adder wants a and b\n    a + b\nsay (give 2 and 3 to adder)`, ["5"]);
equals("machine call as value", `machine double wants a\n    a * 2\nsay (give 4 to double) + 1`, ["9"]);
equals("output value", `machine m wants a\n    output a * 2\n    say "never"\nsay (give 4 to m)`, ["8"]);
equals("bare output returns last value", `machine m wants a\n    a + 1\n    output\nsay (give 4 to m)`, ["5"]);
equals("unplug stops the machine", `machine m wants a\n    unplug\n    say "never"\nuse m`, []);
equals("output value from a nested block", `machine m\n    if 5 is 5\n        output 7\nsay use m`, ["7"]);
equals("output value keeps its own expression", `machine double wants x\n    output x * 2\n    say "never"\nsay (give 4 to double)`, ["8"]);

equals("output ends the loop and the machine", `machine m\n    repeat 3 times\n        say "tick"\n        output 3\n    say "after"\nsay use m`, ["tick", "3"]);
equals("output inside an if ends the machine", `machine m\n    if 5 is 5\n        output 4\n    say "no"\nsay use m`, ["4"]);
equals("unplug inside a loop ends the machine", `machine m\n    repeat 3 times\n        say "tick"\n        unplug\n    say "never"\nuse m`, ["tick"]);
equals("machine parameters are copies", `machine bump wants a\n    change a by 1\nnow x means 5\ngive x to bump\nsay x`, ["5"]);
equals("bag parameters are copies", `machine addOne wants b\n    add 1 to b\nbag nums holds\n    0\ngive nums to addOne\nsay nums's size`, ["1"]);
equals("stop in a machine does not stop the caller's loop", `machine m\n    stop\nrepeat 3 times\n    say bamboo iterator\n    use m`, ["0", "1", "2"]);
equals("iterator stays after the loop", `repeat 2 times\n    say bamboo iterator\nsay bamboo iterator`, ["0", "1", "1"]);
equals("machine calling machine", `machine one wants x\n    x + 1\nmachine two wants x\n    give x to one\nsay (give 1 to two)`, ["2"]);
equals("recursion", `machine fact wants n\n    if n below 2\n        output 1\n    n * (give n - 1 to fact)\nsay (give 4 to fact)`, ["24"]);

// --- comments ---
equals("symbol comment", `> a comment\nsay "after"`, ["after"]);
equals("keyword comment", `comment a comment\nsay "after"`, ["after"]);

// --- errors ---
equals("unknown variable", `say nope`, ["Name **nope** doesn't exist in memory!"]);
equals("select needs numeric indices", `say select "a" to "b" from "abc"`, ["Selecting a piece of text needs two numbers as indices, not **a** and **b**"]);
equals("string index out of range", `say "hi"'s 10`, ["Index **10** is outside **\"hi\"** (size 2)"]);
equals("string size", `say "hello"'s size`, ["5"]);
equals("boolean size", `say true's size`, ["1"]);
equals("modulo number and string", `say 5 mod "hey"`, ["2"]);
equals("exponent on strings is an error", `say "a" ^ "b"`, ["Exponentiation needs two numbers, not string and string"]);
equals("exponent on a boolean is an error", `say (5 is 5) ^ 2`, ["Exponentiation needs two numbers, not bool and number"]);

check("say colours each value without markup inside strings", () =>
{
    const lexer = new Lexer(config);
    const tree = lexer.parse(`say "Score: " + 5`);
    tree.toResult();
    const log = tree.getFeedback().find((fb) => fb.type == "log");
    assert.equal(log.value, "Score: 5");
    assert.match(log.print(), /<span class='value string'>Score: <\/span><span class='value number'>5<\/span>/);
});

check("recursive feedback stays complete and in order", () =>
{
    const lexer = new Lexer(config);
    const tree = lexer.parse(`machine fact wants n\n    say n\n    if n below 2\n        output 1\n    n * (give n - 1 to fact)\nsay (give 3 to fact)`);
    tree.toResult();
    const logs = tree.getFeedback().filter((fb) => fb.type == "log").map((fb) => fb.value);
    assert.deepEqual(logs, ["3", "2", "1", "6"]);
});

check("mixed indentation does not crash", () =>
{
    const out = run(`if 5 is 5\n    say "a"\n\tsay "b"`);
    assert.equal(out.ok, true);
});

// --- parse failures ---
fails("unbalanced parentheses", `say (2 + 3`);
fails("unknown keyword", `frobnicate 5`);
fails("keyword as a name", `put 5 into say`);
fails("missing slash", `say "a" "b"`);

// --- highlighting ---
check("toString produces highlighted markup", () =>
{
    const tree = new Lexer(config).parse(`say "hi"`);
    const html = tree.toString();
    assert.match(html, /class='log-statement'/);
    assert.match(html, /class='value string'/);
});

console.log(`${passed} passed, ${failures.length} failed`);
for(const failure of failures) { console.log("  FAIL " + failure); }
process.exit(failures.length > 0 ? 1 : 0);
