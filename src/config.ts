import Operators from "./nodes/operators"

// these are accessible with the "bamboo NAME" keyword
const builtinGlobals = ["iterator", "value", "random", "time"]

const builtinFunctions = [
    "number", "round", "ceiling", "floor", "abs",
    "string", "uppercase", "lowercase"
]

let baseKeywords = [
    "plus", "minus", "times", "divide", // arithmetic
    "put", "into", "change", "update", "by", "delete", "now", "means", // variables
    "if", "is", "and", "or", "not", "above", "below", "true", "false", "both", "either", // conditionals 
    "stop", "repeat", "skip", "search", // loops
    "machine", "wants", "give", "to", "use", "unplug", "output", // functions
    "say", "comment", // native
    "replace", "with", "select", "in", "from", // (advanced) string manipulation
    "add", "to", "take", "out", "of", "holds", // bags
    "set", "make", // alternative variable syntaxes
]

const keywords = baseKeywords.concat(builtinGlobals).concat(builtinFunctions);
const operators = {
    "identity": Operators.Identity,
    "+": Operators.Add,
    "plus": Operators.Add,
    "-": Operators.Sub,
    "minus": Operators.Sub,
    "*": Operators.Mult,
    "times": Operators.Mult,
    "/": Operators.Div,
    "divide": Operators.Div,
    "%": Operators.Mod,
    "mod": Operators.Mod,
    "^": Operators.Exp,
    "exp": Operators.Exp,
    "=": Operators.Equals,
    "is": Operators.Equals,
    "!": Operators.LogicalNot,
    "not": Operators.LogicalNot,
    "&&": Operators.LogicalAnd,
    "and": Operators.LogicalAnd,
    "||": Operators.LogicalOr,
    "or": Operators.LogicalOr,
    "above": Operators.Above,
    ">": Operators.Above,
    "below": Operators.Below,
    "<": Operators.Below,
    "round": Operators.Round,
    "floor": Operators.Floor,
    "ceiling": Operators.Ceiling,
    "abs": Operators.Absolute,
    "number": Operators.Number,
    "string": Operators.String,
    "uppercase": Operators.UpperCase,
    "lowercase": Operators.LowerCase,
}

const obj = {
    // Safety net for runaways. It used to be 20, which silently cut off `repeat 100 times`.
    maxLoopCount: 100000,
    // `repeat` without a count loops until `stop`, so it needs a cap of its own to keep a program
    // without a stop from flooding the page.
    defaultLoopCount: 20,
    // Machines can call each other (and themselves); this keeps endless recursion from blowing the
    // browser's stack.
    maxCallDepth: 200,
    // A loop can print thousands of lines; the worker shows at most this many so a typo cannot
    // freeze the page with a multi-megabyte slab of HTML.
    maxFeedback: 500,
    workerURL: '/pq-bamboo.worker.js',
    getWorkerURL()
    {
        // @ts-ignore => injected by the Hugo template, so fingerprinted/renamed worker builds keep working
        const injected = (typeof window !== "undefined") ? window.PQ_BAMBOO_WORKER_URL : null;
        return injected || obj.workerURL;
    },
    builtinGlobals: builtinGlobals, 
    tabCharacter: "\u00a0",
    tabSize: 2,
    builtinFunctions: builtinFunctions,
    keywords: keywords,
    operators: operators,
}

export default obj