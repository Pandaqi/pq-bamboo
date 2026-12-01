import Config from "./config"
import Value from "./nodes/value"
import Assignment from "./nodes/assignment"
import Conditional from "./nodes/conditional"
import Delimiter from "./nodes/delimiter"
import Expression from "./nodes/expression"
import Factor from "./nodes/factor"
import Statement from "./nodes/statement"
import Term from "./nodes/term"

import BagPop from "./nodes/bag/bagPop"
import BagPush from "./nodes/bag/bagPush"

import Literal from "./nodes/dataTypes/literal"

import FunctionCall from "./nodes/functions/functionCall"
import FunctionParameter from "./nodes/functions/functionParameter"
import ParamList from "./nodes/functions/paramList"

import BagName from "./nodes/names/bagName"
import BambooKeyword from "./nodes/names/bambooKeyword"
import FactorKeyword from "./nodes/names/factorKeyword"
import FunctionName from "./nodes/names/functionName"
import Keyword from "./nodes/names/keyword"
import Label from "./nodes/names/label"
import ValueNamed from "./nodes/names/valueNamed"
import Variable from "./nodes/names/variable"
import VariableIndexed from "./nodes/names/variableIndexed"

import OperatorSymbol from "./nodes/operators/operatorSymbol"

import BagStatement from "./nodes/statements/bagStatement"
import FunctionStatement from "./nodes/statements/functionStatement"
import IfStatement from "./nodes/statements/ifStatement"
import LogStatement from "./nodes/statements/logStatement"
import LoopStatement from "./nodes/statements/loopStatement"
import SearchStatement from "./nodes/statements/searchStatement"
import RangeLoopStatement from "./nodes/statements/rangeLoopStatement"
import SkipStatement from "./nodes/statements/skipStatement"
import OutputStatement from "./nodes/statements/outputStatement"

import StringReplace from "./nodes/string/stringReplace"
import StringSlice from "./nodes/string/stringSlice"

import Comment from "./nodes/structure/comment"
import Lexer from "./lexer"

//
// Each parser returns another "parser function"
// This is any function that transforms String -> [parsedResult (nodes), unconsumedResult (string)]
//
// @SOURCE: https://github.com/lupomontero/parsing
// This gave me a great headstart. I rewrote it, though, to be more clear and explicit about how it work
// Then I added many more helper functions, and build the Bamboo-specific lexer on top of that
//
const Parser = class 
{
    lexer: Lexer

    setLexer(l:Lexer) { this.lexer = l; }

    //
    // Core chaining functions
    //
    // Goes through the parsers from left to right
    // Returns the first one that has a valid execution
    returnerDefault = (results:any) => { return results; }
    choice = (parsers:Function[], returner:Function = this.returnerDefault) => {
        // A plain loop. The old version recursed through `slice(1)` on every failure, which copied the
        // parser list once per alternative; a statement tries ten alternatives per line.
        const list = parsers.slice();

        return (str:string) => {
            for(let i = 0; i < list.length; i++)
            {
                let parser = list[i];
                if(parser.length == 0) { parser = parser(); }

                const result = parser(str);
                if(result.length) { return [returner(result[0]), result[1]]; }
            }

            return [];
        };
    }

    // Executes multiple parsers in sequence
    // While we have parsers, recurse further into them
    // Until we hit one that fails, or none remain
    reducerDefault = (results:any[]) => { return results.join(''); }
    seq = (parsers:Function[], reducer:Function = this.reducerDefault) => { 
        // A loop with one array. The old version recursed and spread the parsed results on every step,
        // which is O(n^2) copying for a long sequence (a function call with many parameters, a whole
        // number).
        const list = parsers.slice();

        return (str:string) => {
            const parsed = [];
            let remaining = str;

            for(let i = 0; i < list.length; i++)
            {
                let parser = list[i];
                if(parser.length == 0) { parser = parser(); }

                const result = parser(remaining);
                if(!result.length) { return []; }

                parsed.push(result[0]);
                remaining = result[1];
            }

            return [reducer(parsed), remaining];
      };
    }

    // Tries the same parser over and over again, until it can't anymore
    // (So failing doesn't mean the _whole_ thing fails, just that it stops recursing)
    someReduceDefault = (results:any[]) => { return results.join(''); }
    some = (parser:Function, reducer:Function = this.someReduceDefault) => { 
        // One pass, one array. `digits`, `stringChars` and names all sit here, so the old recursion
        // plus array spread made long identifiers and strings quadratic.
        return (str:string) => {
            const parsed = [];
            let remaining = str;

            while(remaining.length > 0)
            {
                const result = parser(remaining);
                if(!result.length) { break; }

                // A parser that consumed nothing would loop forever, which used to blow the stack.
                if(result[1] == remaining) { break; }

                parsed.push(result[0]);
                remaining = result[1];
            }

            if(!parsed.length) { return []; }
            return [reducer(parsed), remaining];
        };
    }
    
    // A "some" parser that's allowed to not consume anything
    maybe = (parser:Function, choiceReducer:Function = undefined, someReducer:Function = undefined) => {
        return this.choice([
            this.some(parser, someReducer),
            this.nothing
        ], choiceReducer);
    }

    // Matches the single character
    char = (c:string) => {
        return (str:string) => {
            if(!str.length) { return []; }
            if(str[0] != c) { return []; }
            return [str[0], str.slice(1)];
        };
    }

    // Matches a single space character (regular space, newline, tab, ...)
    // The ASCII check is the common case; anything else falls back to the full regex.
    isWhitespaceChar = (c:string) => {
        if(!c) { return false; }
        const code = c.charCodeAt(0);
        if(code < 128) { return code == 32 || code == 9 || code == 10 || code == 13 || code == 11 || code == 12; }
        return /\s/.test(c);
    }

    charSpace = (str:string) => {
        if(!str.length) { return []; }
        if(!this.isWhitespaceChar(str[0])) { return []; }
        return [str[0], str.slice(1)];
    };

    // Matches any character within the given range
    // (JavaScript will automatically convert characters to their code, in alphanumeric order)
    range = (start:string, end:string) => {
        return (str:string) => {
            if(str[0] >= start && str[0] <= end)
            {
                return [str[0], str.slice(1)];
            }
            return [];
        }
    }


    //
    // Useful for parsers that might succeed without doing anything (like "maybe")
    //

    nothing = (str:string) => { return ['', str]; }
    all = (str:string) => { return [str, '']; }
    fail = (_str) => { return []; }


    //
    // Helpers for number matching
    //

    zero = this.char('0');
    onenine = this.range('1', '9');
    digit = this.choice([this.zero, this.onenine]);
    digits = this.some(this.digit);
    sign = this.choice([this.char("+"), this.char("-"), this.nothing]);
    
    // Matches an integer of any length
    // Options: 
    // - 1-9 followed by any digits
    // - just one digit
    // - a +/- sign, followed by one of the two options (this option comes later, as +/- takes preference as operator)
    integer = this.choice(
        [
            this.digits,
            this.digit,
            this.seq([this.sign, this.digits]),
        ]);

    // Matches a fraction/float point of any length
    fraction = this.choice([
        this.seq([this.char("."), this.digits]),
        this.nothing
    ]);

    // 
    // Helpers for variables
    //
    varChar = (first = false) => {
        // @TODO: move this to the BAMBOO CONFIG
        const validFirstTokens = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_";
        const validVariableTokens = validFirstTokens + "0123456789";
        return (str:string) => {
            if(first) { return this.charChoice(validFirstTokens)(str); }
            return this.charChoice(validVariableTokens)(str);
        }
    }
    // One regex instead of a first-character parser plus a `some` over the rest.
    varChars = (str:string) => {
        const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(str);
        if(!match) { return []; }
        return [match[0], str.slice(match[0].length)];
    }

    // Every keyword, for the "is this name actually a keyword?" check that every identifier runs.
    keywordSet = new Set(Config.keywords);
    startsWithKeyword = (str:string) => {
        const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(str);
        if(!match) { return false; }
        const word = match[0];
        if(!this.keywordSet.has(word)) { return false; }
        return word.length == str.length || this.isWhitespaceChar(str[word.length]);
    }

    // Matches if the first character is any from the given list 
    // (can be an array or a string of characters)
    charChoice = (longstring) => {
        return (str:string) => {
            if(!str.length) { return []; }
            if(!longstring.includes(str[0])) { return []; }
            return [str[0], str.slice(1)];
        }
    }

    charChoiceList = (list) => {
        return (str:string) => {
            const arr = [];
            for(const elem of list)
            {
                arr.push(this.charChoice(elem));
            }
            return this.choice(arr)(str);
        }
    }


    //
    // Helpers for string matching
    //

    // Matches a string of multiple characters 
    chars = (c) => {
        return (str:string) => {
            if(str.length < c.length) { return []; }
            const match = (str.slice(0, c.length) == c);
            if(!match) { return []; }
            return [str.slice(0, c.length), str.slice(c.length)];
        }
    }

    // Matches anything BUT the given character
    // @IMPROV: can I create one helper function "not" that will just invert whatever parsers are put into it?
    charNot = (c) => {
        return (str:string) => {
            if(str.length && str[0] === c) { return []; }
            return [str[0], str.slice(1)];
        }
    }

    charsNot = (c) => {
        return (str:string) => {
            if(str.length && c.includes(str[0])) { return []; }
            return [str[0], str.slice(1)];
        }
    }

    stringChar = this.charsNot(['"', '\n', '\n\r', '\r']);

    // Straight scan to the closing quote (or end of line). The old version ran a `some` parser per
    // character and joined the pieces, which was quadratic on long strings and comments.
    stringChars = (str:string) => {
        let i = 0;
        while(i < str.length)
        {
            const c = str[i];
            if(c == '"' || c == '\n' || c == '\r') { break; }
            i++;
        }
        return [str.slice(0, i), str.slice(i)];
    }

    //
    // Literals
    //

    // Matches a boolean
    boolReturner = (res) => { return new Value(res == "true", "bool"); };
    bool = this.choice([this.chars("true"), this.chars("false")], this.boolReturner);

    // Matches a full number (int or float)
    // @NOTE: no parseFloat or anything happens, as the exact _string_ typed needs to be maintained!
    number = (str:string) => {
        const match = /^[+-]?[0-9]+(\.[0-9]+)?/.exec(str);
        if(!match) { return []; }
        return [new Value(match[0], "number"), str.slice(match[0].length)];
    }

    // Matches a string
    stringReduce = ([open,content,close]) => { return new Value(content, "string", open, close); };
    string = this.seq([this.char('"'), this.stringChars, this.char('"')], this.stringReduce);


    // Matches a literal value
    literalReturner = (val) => { return new Literal(val); }
    literal = this.choice([
        this.bool,
        this.number,
        this.string
    ], this.literalReturner);  

    //
    // Controlling (loose) spacing
    //

    // Both used to be `some(charSpace)` wrappers, which built an array of single characters and
    // joined it again for every token in the line. A scan returns the same slice directly.
    skipSpace = (str:string) => {
        let i = 0;
        while(i < str.length && this.isWhitespaceChar(str[i])) { i++; }
        return [str.slice(0, i), str.slice(i)];
    }

    optSpace = this.skipSpace; // optional space
    reqSpace = (str:string) => { // required space, unless it's the end of the line (str is empty)
        if(str.length <= 0) { return this.nothing(str); }
        const res = this.skipSpace(str);
        if(!res[0].length) { return []; }
        return res;
    }

    // matches if the exact chars are present AND it has a space/separator immediately after it
    // (so the string/name can't change into something longer)
    charsExact = (c) => {
        return (str:string) => {
            if(str.length > c.length) { 
                const nextCharIsSpace = this.isWhitespaceChar(str[c.length]);
                if(!nextCharIsSpace) { return [] }
            }
            return this.chars(c)(str);
        }
    }

    //
    //
    //
    // Specific to my language
    //
    //
    //

    //
    // Operators, keywords and names (variable, function param, ...)
    //

    operator = (c = "+", needsSpace = false) => {
        return (text:string) => {
            const reducer = ([s1,op,s2]) => { return new OperatorSymbol(this.lexer.config, s1,op,s2); }

            let parserSequence = this.seq([this.optSpace, this.chars(c), this.optSpace], reducer);
            if(needsSpace) {  parserSequence = this.seq([this.optSpace, this.chars(c), this.reqSpace], reducer); }

            return parserSequence(text);
        }
    }

    keywordReducer = ([s1,k,s2]) => { return new Keyword(s1,k,s2); }
    keyword = (k:string) => {
        return this.seq([this.optSpace, this.chars(k), this.reqSpace], this.keywordReducer);
    }

    keywordChoiceList = Config.keywords.map((elem) => this.charsExact(elem));
    iskeyword = this.choice(this.keywordChoiceList);

    namedValue = (reducer) => {
        return (text:string) => {
            // A set lookup instead of trying every keyword parser in turn; this runs for every
            // variable, bag and machine name on the page.
            if(this.startsWithKeyword(text)) { return this.fail(text); }
            const res = this.varChars(text);
            if(!res.length) { return this.fail(text); }
            return [reducer([res[0]]), res[1]];
        }
    }
    
    bagNameReducer = ([v]) => { return new BagName(v); }
    bagName = this.namedValue(this.bagNameReducer);

    functionNameReducer = ([v]) => { return new FunctionName(v); }
    functionName = this.namedValue(this.functionNameReducer);

    functionParamReducer = ([v]) => { return new FunctionParameter(v); }
    functionParameter = this.namedValue(this.functionParamReducer);

    variableReducer = ([v]) => { return new Variable(this.lexer, v); }
    variable = this.namedValue(this.variableReducer);

    possessiveReducer = ([s1,p,s2]) => { return new Delimiter(s1+p+s2, "possessive"); }
    possessive = this.seq([this.optSpace, this.chars("'s"), this.optSpace], this.possessiveReducer)

    labelReducer = ([v]) => { return new Label(v); }
    label = this.seq([
        this.choice([this.literal, this.variable, () => this.evaluation])
    ], this.labelReducer);

    variableIndexedReducer = ([v,p,l]) => { return new VariableIndexed(v,p,l); }
    variableIndexed = this.seq([
        this.variable,
        this.possessive,
        this.label
    ], this.variableIndexedReducer)

    //
    // Function calls
    //

    // @TODO: optimize and clean this up
    paramList = (asValue = false) => {
        return (text:string) => {
            let dataType : Function = this.functionParameter;
            if(asValue) { dataType = () => this.evaluation; }

            const someReducer = (res) => { return res.flat(); }
            const extraReducer = ([k,param]) => { return [k, param]; }
            const extraParams = this.maybe(
                this.seq([this.keyword("and"), dataType], extraReducer), 
                undefined, someReducer
            );

            const reducer = ([v1,rest]) => {
                return new ParamList(v1, rest);
            }
            return this.seq([dataType, extraParams], reducer)(text);
        }
    }

    functionCallReducer = ([k1,c,k2,f]) => { return new FunctionCall(this.lexer,k1,c,k2,f); }
    
    functionCallWithParams = this.seq([
        this.keyword("give"),
        this.paramList(true),
        this.keyword("to"),
        this.functionName
    ], this.functionCallReducer);
    
    functionCallWithoutParams = this.seq([
        this.keyword("use"),
        this.functionName,
    ], this.functionCallReducer)

    functionCall = this.choice([
        this.functionCallWithoutParams,
        this.functionCallWithParams
    ]);
    
    //
    // Now we get to the actual "grammar"
    // => All the building blocks, from tiniest to largest, that create the syntax
    //

    factorBracket = this.seq(
        [this.char("("), this.optSpace, () => this.evaluation, this.optSpace, this.char(")")],
        ([o,s1,v,s2,c]) => { return new Factor(o+s1, v, s2+c); }
    )

    literalNamedReducer = ([n,k,c]) => { return new ValueNamed(n,k,c); }
    literalNamed = this.seq([
        this.bagName,
        this.keyword("means"),
        () => this.evaluation
    ], this.literalNamedReducer)

    factorBase = this.choice(
        [
            this.factorBracket,
            this.literalNamed,
            this.literal,
            this.functionCall,
            () => this.bambooKeyword,
            () => this.factorKeyword,
            this.variable,
        ]);

    // Anything that produces a value can be indexed with the possessive: a variable, a literal, a
    // bracketed expression, a machine call, a bamboo global. It used to be variables only, so
    // `"hello"'s size` did not parse even though the documentation promised it.
    factor = (str:string) => {
        const base = this.factorBase(str);
        if(!base.length) { return []; }

        const possessive = this.possessive(base[1]);
        if(!possessive.length) { return base; }

        const label = this.label(possessive[1]);
        if(!label.length) { return base; }

        return [new VariableIndexed(base[0], possessive[0], label[0]), label[1]];
    }

    termOperator = (op:string, needsSpace:boolean) => {
        return this.seq(
            [this.operator(op, needsSpace), () => this.term], 
            ([op,t]) => { return { op: op, term: t } }
        );
    }

    termChoice = this.choice(
        [
            this.termOperator("^", false),
            this.termOperator("exp", true),
            this.termOperator("*", false),
            this.termOperator("times", true),
            this.termOperator("/", false),
            this.termOperator("divide", true),
            this.termOperator("%", false),
            this.termOperator("mod", true),
            this.nothing
        ])

    termReducer = ([f,data]) => { 
        if(!data) { return f; }
        return new Term(f, data.op, data.term); 
    }
    term = this.seq([this.factor, this.termChoice], this.termReducer);

    exprOperator = (op:string, needsSpace:boolean) => {
        return this.seq(
            [this.operator(op, needsSpace), () => this.expression], 
            ([op,expr]) => { return { op: op, expr: expr }; }
        );
    }

    exprChoice = this.choice(
        [
            this.exprOperator("+", false),
            this.exprOperator("plus", true),
            this.exprOperator("-", false),
            this.exprOperator("minus", true),
            this.nothing
        ])

    expressionReducer = ([t,data]) => { 
        if(!data) { return t; }
        return new Expression(t, data.op, data.expr); 
    }
    expression = this.seq([this.term,this.exprChoice], this.expressionReducer);

    condOneOperator = (op:string, needsSpace:boolean) => {
        const oneReducer = ([expr,k1,cond]) => { return new Conditional(null, expr, k1, cond); }

        return this.seq([
            this.expression, 
            this.operator(op, needsSpace), 
            () => this.conditional
        ], oneReducer);
    }

    condTwoOperator = (kw:string, op:string, needsSpace:boolean) => {
        const twoReducer = ([k1,expr,k2,cond]) => { return new Conditional(k1, expr, k2, cond); }

        return this.seq([
            this.keyword(kw), 
            this.expression, 
            this.operator(op, needsSpace), 
            () => this.conditional
        ], twoReducer);
    }

    unaryReducer = ([op,cond]) => { return new Conditional(null, null, op, cond); }
    unaryNot = this.choice([
            this.seq([this.operator("!", false), () => this.conditional], this.unaryReducer),
            this.seq([this.operator("not", true), () => this.conditional], this.unaryReducer)
        ]);

    condOneKeyword = this.choice(
        [
            this.condOneOperator("=", false),
            this.condOneOperator("is", true),
            this.condOneOperator(">", false),
            this.condOneOperator("above", true),
            this.condOneOperator("<", false),
            this.condOneOperator("below", true),
        ])

    condTwoKeyword = this.choice(
        [
            this.condTwoOperator("both", "and", true),
            this.condTwoOperator("either", "or", true)
        ])

        comparisonOperatorParsers = [
        this.operator("=", false),
        this.operator("is", true),
        this.operator(">", false),
        this.operator("above", true),
        this.operator("<", false),
        this.operator("below", true)
    ];

    //
    // The old version was `choice([unaryNot, condTwoKeyword, condOneKeyword, expression])`, and
    // `condOneKeyword` starts by parsing a full expression. A line like `say a + b + c` therefore
    // parsed the expression twice: once to find a comparison that was not there, then again.
    //
    // Here the left expression is parsed once, and the comparison is looked for after it. Unary and
    // two-keyword conditions still come first, because they decide the shape of the line before any
    // expression exists.
    //
    conditional = (str:string) => {
        const unary = this.unaryNot(str);
        if(unary.length) { return unary; }

        const twoKeyword = this.condTwoKeyword(str);
        if(twoKeyword.length) { return twoKeyword; }

        const left = this.expression(str);
        if(!left.length) { return []; }

        for(const parser of this.comparisonOperatorParsers)
        {
            const op = parser(left[1]);
            if(!op.length) { continue; }

            const right = this.conditional(op[1]);
            if(!right.length) { continue; }

            return [new Conditional(null, left[0], op[0], right[0]), right[1]];
        }

        return left;
    }
    
    factorKeywordChoice = () => {
        const arr = [];
        for(const func of Config.builtinFunctions)
        {
            arr.push(this.keyword(func))
        }

        return this.choice(arr);
    }

    factorKeyword = this.seq(
        [this.factorKeywordChoice(), () => this.conditional],
        ([k,v]) => { return new FactorKeyword(k, v); }
    )

    bambooGlobalChoice = () => {
        const arr = [];
        for(const bambooGlobal of Config.builtinGlobals)
        {
            arr.push(this.chars(bambooGlobal));
        }
        return this.choice(arr);
    }
    bambooKeyword = this.seq(
        [this.keyword("bamboo"), this.bambooGlobalChoice()],
        ([k1,k2]) => { return new BambooKeyword(this.lexer,k1,k2); }
    )

    replaceReducer = ([k1,c1,k2,c2,k3,c3]) => { return new StringReplace(k1,c1,k2,c2,k3,c3); }
    stringReplace = this.seq([
        this.keyword("replace"),
        () => this.evaluation,
        this.keyword("with"),
        () => this.evaluation,
        this.keyword("in"),
        () => this.evaluation
    ], this.replaceReducer)

    sliceReducer = ([k1,c1,k2,c2,k3,c3]) => { return new StringSlice(k1,c1,k2,c2,k3,c3); }
    stringSlice = this.seq([
        this.keyword("select"),
        () => this.evaluation,
        this.keyword("to"),
        () => this.evaluation,
        this.keyword("from"),
        () => this.evaluation
    ], this.sliceReducer)

    bagPushReducer = ([k1,v,k2,b]) => { return new BagPush(this.lexer,k1,v,k2,b); }
    bagPush = this.seq([
        this.keyword("add"),
        this.choice([
            () => this.evaluation,
            this.literalNamed
        ]),
        this.keyword("to"),
        this.bagName
    ], this.bagPushReducer)

    bagPopReducer = ([k1,key,k2,k3,b]) => { return new BagPop(this.lexer,k1,key,k2,k3,b); }
    bagPop = this.seq([
        this.keyword("take"),
        this.choice([
            () => this.evaluation,
            this.nothing
        ]),
        this.keyword("out"),
        this.keyword("of"),
        this.bagName
    ], this.bagPopReducer)
    
    // `bamboo <global>` and the built-in functions are factors now, so the conditional below reaches
    // them and can also see the rest of the line (`if bamboo value is "B"`). Listing them here as
    // well made them match alone and leave the comparison unconsumed.
    evaluation = this.choice(
        [
            this.bagPush,
            this.bagPop,
            this.stringReplace,
            this.stringSlice,
            this.conditional
        ])

    // @TODO: probably just rewrite this into separate cases, 
    // much cleaner to read (with no performance hit)
    loopReducer = ([k1,c,k2]) => { return new LoopStatement(k1,c,k2); }
    blockSomeReducer = (res) => { return res[0]; } // take the first thing from each list
    repeatStatement = this.seq(
        [
            this.keyword("repeat"),
            this.maybe(this.evaluation, undefined, this.blockSomeReducer),
            this.maybe(this.keyword("times"), undefined, this.blockSomeReducer)
        ], 
        this.loopReducer
    )

    // `repeat A to B` has to be tried before the plain repeat, or the `A` is taken as a count and the
    // rest of the line is left over.
    rangeLoopReducer = ([k1,a,k2,b]) => { return new RangeLoopStatement(k1,a,k2,b); }
    rangeLoopStatement = this.seq(
        [
            this.keyword("repeat"),
            this.evaluation,
            this.keyword("to"),
            this.evaluation
        ],
        this.rangeLoopReducer
    )

    loopStatement = this.choice([
        this.rangeLoopStatement,
        this.repeatStatement
    ])

    outputReducer = ([k,v]) => { return new OutputStatement(k, v); }
    outputStatement = this.seq(
        [
            this.keyword("output"),
            this.maybe(this.evaluation, undefined, this.blockSomeReducer)
        ],
        this.outputReducer
    )

    skipReducer = ([k,v]) => { return new SkipStatement(k, v); }
    skipStatement = this.seq(
        [
            this.keyword("skip"),
            this.maybe(this.evaluation, undefined, this.blockSomeReducer)
        ],
        this.skipReducer
    )

    searchReducer = ([k,v]) => { return new SearchStatement(k,v); }
    searchStatement = this.seq(
        [
            this.keyword("search"),
            this.evaluation
        ],
        this.searchReducer
    )

    functionStatementReducer = ([k1,v,k2,p]) => { return new FunctionStatement(k1,v,k2,p); }
    functionStatement = this.seq(
        [
            this.keyword("machine"),
            this.functionName,
            this.maybe(this.keyword("wants"), undefined, this.blockSomeReducer),
            this.maybe(this.paramList(false), undefined, this.blockSomeReducer)
        ], 
        this.functionStatementReducer
    );

    commentReducer = ([op,content]) => { return new Comment(op, content); }
    comment = this.seq([
        this.choice([this.char(">"), this.keyword("comment")]),
        this.stringChars
    ], this.commentReducer);

    logReducer = ([k,c]) => { return new LogStatement(k,c); }
    logStatement = this.seq([this.keyword("say"), this.evaluation], this.logReducer);

    assignmentReducer = ([k1,c,k2,v]) => { return new Assignment(k1,c,k2,v); }
    assignmentNow = this.seq([
        this.keyword("now"),
        this.variable,
        this.keyword("means"),
        this.evaluation
    ], this.assignmentReducer)

    assignmentPut = this.seq([
        this.keyword("put"),
        this.evaluation,
        this.keyword("into"),
        this.variable
    ], this.assignmentReducer);

    assignmentChange = this.seq([
        this.keyword("change"),
        this.variable,
        this.keyword("by"),
        this.evaluation
    ], this.assignmentReducer)

    assignmentUpdate = this.seq([
        this.keyword("update"),
        this.variable,
        this.keyword("by"),
        this.evaluation
    ], this.assignmentReducer);

    assignmentDelete = this.seq([
        this.keyword("delete"),
        this.variable
    ], this.assignmentReducer);

    assignmentSet = this.seq([
        this.keyword("set"),
        this.variable,
        this.keyword("to"),
        this.evaluation
    ], this.assignmentReducer);

    assignmentMake = this.seq([
        this.keyword("make"),
        this.variable,
        this.optSpace,
        this.evaluation
    ], this.assignmentReducer);

    assignment = this.choice([
        this.assignmentNow,
        this.assignmentPut,
        this.assignmentChange,
        this.assignmentUpdate,
        this.assignmentDelete,
        this.assignmentSet,
        this.assignmentMake
    ]);

    ifReducer = ([k,cond]) => { return new IfStatement(k, cond); }
    ifStatement = this.seq([this.keyword("if"), this.evaluation], this.ifReducer);

    bagReducer = ([k1,v,k2]) => { return new BagStatement(k1, v, k2); }
    // `bag NAME` makes an empty bag; `bag NAME holds` fills it with the indented lines below.
    bagStatement = this.seq([
        this.keyword("bag"),
        this.bagName,
        this.maybe(this.keyword("holds"), undefined, this.blockSomeReducer)
    ], (parts) => { return new BagStatement(parts[0], parts[1], parts[2]); })

    oneKeywordStatements = this.choice(
        [
            this.keyword("stop"), 
            this.keyword("skip"), 
            this.keyword("unplug"), 
            this.keyword("output")
        ]);

    multiKeywordStatements = this.choice(
        [
            this.logStatement,
            this.ifStatement,
            this.loopStatement,
            this.searchStatement,
            this.functionStatement,
            this.bagStatement,
            this.assignment,
            this.comment,
            this.evaluation
        ]) 

    statementChain = this.choice(
        [this.oneKeywordStatements, this.multiKeywordStatements],
        (val) => { return new Statement(val); }
    )

    //
    // Statement dispatch
    //
    // Almost every line starts with the word that decides what it is: `say`, `if`, `put`, a machine
    // call, a bare expression. The old path tried ten statement parsers in order for every line, and
    // the expression parser then tried eight built-in keywords before it reached the actual
    // expression.
    //
    // This picks the parser from the first word, and falls back to the full chain when that fails, so
    // an invalid line still gets the same (failing) result as before.
    //

    statementMap: Map<string, Function> = null;
    buildStatementMap()
    {
        const map = new Map<string, Function>();
        const assign = (words:string[], parser:Function) => { for(const w of words) { map.set(w, parser); } };

        assign(["say"], this.logStatement);
        assign(["if"], this.ifStatement);
        assign(["repeat"], this.loopStatement);
        assign(["search"], this.searchStatement);
        assign(["machine"], this.functionStatement);
        assign(["bag"], this.bagStatement);
        assign(["now", "put", "change", "update", "delete", "set", "make"], this.assignment);
        assign(["comment"], this.comment);
        assign(["stop", "unplug"], this.oneKeywordStatements);
        assign(["output"], this.outputStatement);
        assign(["skip"], this.skipStatement);

        // the start of an expression that is not a plain factor
        assign(["give", "use"], this.functionCall);
        assign(["add"], this.bagPush);
        assign(["take"], this.bagPop);
        assign(["replace"], this.stringReplace);
        assign(["select"], this.stringSlice);
        assign(["bamboo"], this.bambooKeyword);
        assign(Config.builtinFunctions, this.factorKeyword);

        this.statementMap = map;
    }

    statement = (str:string) => {
        if(!this.statementMap) { this.buildStatementMap(); }

        let fast = [];
        if(str[0] == ">") { fast = this.comment(str); }
        else
        {
            const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(str);
            const parser = match ? this.statementMap.get(match[0]) : null;
            if(parser) { fast = parser(str); }
        }

        if(fast.length) { return [new Statement(fast[0]), fast[1]]; }
        return this.statementChain(str);
    }
  
}

const p = new Parser();
export default p;