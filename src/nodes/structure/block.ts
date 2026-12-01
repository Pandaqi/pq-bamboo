import Config from "../../config"
import Value from "../value"
import Bag from "../dataTypes/bag"
import EmptyLine from "./emptyLine"
import Function from "../function"
import IfStatement from "../statements/ifStatement"
import LoopStatement from "../statements/loopStatement"
import SearchStatement from "../statements/searchStatement"
import RangeLoopStatement from "../statements/rangeLoopStatement"
import SkipStatement from "../statements/skipStatement"
import OutputStatement from "../statements/outputStatement"
import { loopControl } from "../../helpers/loopControl"
import BagStatement from "../statements/bagStatement"
import FunctionStatement from "../statements/functionStatement"
import Lexer from "../../lexer"
import Statement from "../statement"
import MemoryContext from "../memoryContext"
import Feedback from "../../helpers/feedback"

type Header = Statement;

interface HeaderResult
{
    execute: boolean,
    loop: boolean,
    loopCount: number,
    loopValues: any[],
    loopValueAt?: (i:number) => any,
    newContext: boolean,
    bag: Bag,
    keywords: any[],
    result: Value
}

export default class Block 
{
    lexer: Lexer
    content: (Block | Statement)[]
    memory: Record<string,any>; // @TODO: It's a bit iffy with the memory and the memory context stuff, because half the time I just use a raw dictionary for some reason :/
    parentMemory: MemoryContext
    header: Header // @TODO: similarly, I'm unsure about the exact structure of Header now and how it's used, should need clearer types
    parent: Block
    feedback: Feedback[]
    
    constructor(lexer:Lexer)
    {
        this.lexer = lexer;
        this.content = []; // a list of statements or blocks (mixed)
        this.header = null;
        this.parent = null;
        this.feedback = [];
        this.memory = {};
    }

    getLexer()
    {
        return this.lexer;
    }

    addBlock(b:Block)
    {
        this.content.push(b);
    }

    addStatement(s:Statement)
    {
        this.content.push(s);
    }

    getParentBlock()
    {
        return this.parent;
    }

    setParentBlock(b:Block)
    {
        b.addBlock(this)
        this.parent = b;
    }

    setHeader(h:Header)
    {
        this.header = h;
    }

    toString()
    {
        let arr = [];

        if(this.header)
        {
            arr.push(this.header.toString());
        }

        for(const cont of this.content)
        {
            arr.push(cont.toString());
        }

        return "<span class='block'>" + arr.join("\n") + "</span>";
    }

    toResult(onlyBody = false)
    {
        // Feedback is collected in execution order on the lexer, not per block. Recursive machine
        // calls reuse one block, so a per-block array lost or mixed lines of output.
        if(!this.parent) { this.lexer.feedbackLog = []; }
        this.feedback = [];
        this.parentMemory = this.lexer.memory.getLastContext();

        const header = this.toHeaderResult(onlyBody);

        if(header.result.type != "nothing") 
        { 
            const headerLineNum = this.header.getLineNumber();
            this.pushFeedback(header.result.print(headerLineNum));
        }

        // if we don't execute our body, return our header and stop
        if(!header.execute) 
        { 
            this.bubbleUpFeedback();
            return header.result; 
        }

        if(header.newContext) { this.lexer.memory.pushContext(this, this.memory); }

        const contentStripped = [];
        for(const cont of this.content)
        {
            const isEmptyLine = (cont instanceof EmptyLine);
            if(isEmptyLine) { continue; }
            contentStripped.push(cont);
        }

        // If we handle a _statement_, we'll get a single result that nobody else has handled yet
        // So we print those into feedback, and hand this to our parent at the end
        // (Block nodes will already have handled their own statements and thus given their feedback)

        let loopCounter = 0;
        let skipAhead = 0;
        const loopValues = header.loopValues;
        let lastResult = new Value();
        const allResults = header.bag ?? new Bag("unnamed");

        // Every block used to publish `bamboo iterator`/`bamboo value`, so any nested `if` or machine
        // call reset them to 0/nothing. Only a loop publishes them now, and each block restores what
        // it found, so a loop inside a machine (or the other way around) no longer clobbers the loop
        // that is actually running.
        // Only loops touch these, so only loops pay for saving them.
        const restoresBambooState = header.loop;
        const outerIterator = restoresBambooState ? this.lexer.getBambooMemory("iterator") : null;
        const outerValue = restoresBambooState ? this.lexer.getBambooMemory("value") : null;

        try
        {
            // A loop that may not run at all (`repeat 0 times`, `search` over an empty bag) has to be
            // skipped before the body; it used to run once because a count of zero looked like "not a
            // loop" and every block without a loop runs its body once.
            if(header.loop && header.loopCount <= 0)
            {
                this.bubbleUpFeedback();
                this.toHeaderCleanup(header);
                return new Value();
            }

            while(true) 
            {
                let stopLooping = !header.loop;

                if(header.loop)
                {
                    this.lexer.setBambooMemory("iterator", new Value(loopCounter, "number"));
                    const val = header.loopValueAt
                        ? header.loopValueAt(loopCounter)
                        : (loopCounter < loopValues.length ? loopValues[loopCounter] : new Value("No loop value (possibly not looping over a bag?)", "error"));
                    this.lexer.setBambooMemory("value", val);
                }
                
                for(const cont of contentStripped)
                {
                    // A nested block already asked to leave (output/unplug), so do not run anything else.
                    if(loopControl.halted)
                    {
                        if(this.isControlOwner())
                        {
                            if(loopControl.output) { lastResult = loopControl.output; }
                            loopControl.output = null;
                            loopControl.halted = false;
                        }
                        stopLooping = true;
                        break;
                    }

                    const res = cont.toResult();
                    if(!res) { continue; }

                    const isBlock = cont instanceof Block;
                    const isSkip = !isBlock && (cont as Statement).isDefinition(SkipStatement);
                    const isOutput = !isBlock && (cont as Statement).isDefinition(OutputStatement);
                    if(!isBlock) { 
                        const lineNumber = cont.getLineNumber();
                        this.pushFeedback(res.print(lineNumber)); 
                    }

                    const keyword = res.getKeyword();
                    const listenToKeyword = header.keywords.includes(keyword);

                    // `output` and `unplug` end the machine, not merely the block they sit in. The
                    // signal travels up through nested blocks/loops until the machine (or the whole
                    // program) consumes it.
                    if(isOutput || res.isKeyword("output") || res.isKeyword("unplug")) { loopControl.halted = true; }

                    if(loopControl.halted)
                    {
                        if(loopControl.output) { lastResult = loopControl.output; loopControl.output = null; }
                        else if(isOutput) { /* bare output keeps the last value */ }
                        else if(!res.isKeyword("output") && !res.isKeyword("unplug")) { lastResult = res; }

                        if(this.isControlOwner())
                        {
                            loopControl.halted = false;
                        }

                        stopLooping = true;
                        break;
                    }

                    // `stop` and `skip` belong to a loop: pass them along until one catches them.
                    if(res.isKeyword("stop") || res.isKeyword("skip"))
                    {
                        if(listenToKeyword)
                        {
                            if(res.isKeyword("skip"))
                            {
                                // SkipStatement parks the number here, so a skip inside an `if` still reaches the loop.
                                const count = isSkip ? (cont as Statement).getDefinition().getCount() : loopControl.skip;
                                skipAhead = Math.max(0, count - 1);
                                loopControl.skip = 0;
                                break;
                            }

                            stopLooping = true;
                            break;
                        }

                        // No loop here: a machine (or the program) owns the signal and ends its own
                        // body. It must not travel on and stop the loop that called the machine.
                        if(this.isControlOwner()) { stopLooping = true; break; }

                        lastResult = res;
                        stopLooping = true;
                        break;
                    }

                    lastResult = res;
                    // Only a bag block collects its statements. Doing this for every block made each line
                    // pay for a growing object (Object.keys on every add), which is quadratic.
                    if(header.bag) { allResults.addValue(res); }
                }

                loopCounter += 1 + Math.max(0, skipAhead);
                skipAhead = 0;
                stopLooping = stopLooping || (loopCounter >= header.loopCount) || (loopCounter >= Config.maxLoopCount);
                if(stopLooping) { break; }
            }

            this.bubbleUpFeedback();
            this.toHeaderCleanup(header);

            return lastResult;
        }
        finally
        {
            // Only restore what was there. After a top-level loop, `bamboo iterator`/`value` keep
            // their last value (as they always did), so printing them afterwards still works.
            if(restoresBambooState)
            {
                if(outerIterator !== undefined) { this.lexer.setBambooMemory("iterator", outerIterator); }
                if(outerValue !== undefined) { this.lexer.setBambooMemory("value", outerValue); }
            }
        }
    }

    // A machine (or the whole program) is where an `output`/`unplug` comes to rest. Loops and `if`
    // blocks only pass the signal along.
    isControlOwner()
    {
        if(!this.parent) { return true; }
        return !!(this.header && this.header.isDefinition(FunctionStatement));
    }

    bubbleUpFeedback()
    {
        const topLevelBlock = !this.parent;
        if(topLevelBlock) { return; }
        this.parent.addFeedback(this.feedback);
    }

    addFeedback(extraFeedback:Feedback[])
    {
        this.feedback = this.feedback.concat(extraFeedback);
    }

    pushFeedback(fb:Feedback)
    {
        this.feedback.push(fb);
        this.lexer.feedbackLog.push(fb);
    }

    getFeedback()
    {
        return this.parent ? this.feedback : this.lexer.feedbackLog;
    }

    toHeaderCleanup(header)
    {
        if(header.newContext) { this.lexer.memory.popContext(); }
    }

    toHeaderResult(onlyBody = false)
    {
        const obj : HeaderResult = { 
            execute: true, 
            loop: false, 
            loopCount: 1, 
            loopValues: [],
            newContext: false, 
            bag: null,
            keywords: [],
            result: new Value()
        };

        if(!this.header) { return obj; }

        const ifStatement = this.header.isDefinition(IfStatement);
        const loopStatement = this.header.isDefinition(LoopStatement);
        const rangeLoopStatement = this.header.isDefinition(RangeLoopStatement);
        const searchStatement = this.header.isDefinition(SearchStatement);
        const bagStatement = this.header.isDefinition(BagStatement);
        const functionStatement = this.header.isDefinition(FunctionStatement);
        
        // @NOTE: need to set keywords here, because function header isn't executed when function executed
        // @IMPROV: find a cleaner way to do this (than the `onlyBody` param and exceptions)
        if(functionStatement) { obj.keywords = ["unplug", "output"]; }

        // any subtype of statement creates a new memory context,
        // even if they only execute their body
        obj.newContext = true;
        if(onlyBody) { return obj; }

        if(ifStatement)
        {
            obj.execute = this.header.getDefinition().isTrue();
            if(!obj.execute) { obj.result.set("If statement false; skipped", "parser") }
            return obj;
        }

        if(loopStatement)
        {
            obj.loopCount = this.header.getDefinition().getLoopCount();
            obj.loop = true;
            obj.keywords = ["stop", "skip"];
            obj.result.set("Loop statement (" + obj.loopCount + " times)", "parser")
            return obj;
        }

        if(rangeLoopStatement)
        {
            obj.loopCount = this.header.getDefinition().getLoopCount();
            obj.loop = true;
            // Generated per iteration instead of up front: `repeat 1 to 1000000` used to build a
            // million Values (and `repeat 1 to 100000000` simply ran out of memory) before the first
            // run of the body, even if that body stops immediately.
            obj.loopValueAt = (i:number) => this.header.getDefinition().getLoopValue(i);
            obj.keywords = ["stop", "skip"];
            obj.result.set("Loop statement (range)", "parser");
            return obj;
        }

        if(searchStatement)
        {
            obj.loopCount = this.header.getDefinition().getLoopCount();
            obj.loop = true;
            obj.loopValues = this.header.getDefinition().getLoopValues();
            obj.keywords = ["stop", "skip"];
            obj.result.set("Loop statement (through bag)", "parser");
            return obj;
        }

        if(bagStatement)
        {
            const name = this.header.getDefinition().getBagName();
            const bagNode = new Bag(name);
            this.parentMemory.set(name, bagNode);
            obj.result.set("Bag defined", "parser");
            obj.bag = bagNode;
            return obj;
        }

        if(functionStatement)
        {
            const name = this.header.getDefinition().getFunctionName();
            const functionNode = new Function(name, this, this.memory);
            this.parentMemory.set(name, functionNode);
            this.lexer.registerFunction(name, functionNode);
            obj.execute = false;
            obj.result.set("Machine defined with name " + name, "parser");
            return obj;
        }

        return obj;
    }


}