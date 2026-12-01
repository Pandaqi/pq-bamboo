import Memory from "./nodes/memory"
import Block from "./nodes/structure/block"
import EmptyLine from "./nodes/structure/emptyLine"
import Parser from "./parser"
import Config from "./config"
import { CodeBlockConfig } from "./codeblock";

export default class Lexer 
{
    config: CodeBlockConfig;
    memory: Memory;
    memoryGlobal: Record<string,any>;
    // Machines live in their own registry so a machine can call another one (or itself) without
    // seeing the caller's variables. Memory deliberately blocks scope inside a machine.
    functions: Record<string,any> = {};
    callDepth = 0;
    feedbackLog: any[] = [];

    constructor(cfg:CodeBlockConfig)
    {
        this.config = cfg;
        this.memory = new Memory(cfg);
        this.memoryGlobal = this.memory.pushContext();
        this.memoryGlobal["bamboo"] = {};
    }

    getBambooMemory(key:string)
    {
        return this.memoryGlobal["bamboo"][key];
    }

    setBambooMemory(key:string, value:any)
    {
        this.memoryGlobal["bamboo"][key] = value;
    }

    registerFunction(name:string, fn:any)
    {
        this.functions[name] = fn;
    }

    getFunction(name:string)
    {
        return this.functions[name];
    }

    getMemory()
    {
        return this.memory;
    }

    isInvalid(res)
    {
        return !(res instanceof Block);
    }

    isEmptyLine(text:string)
    {
        return !/\S/.test(text);
    }

    parse(text:string)
    {
        const res = this.parseCode(text);
        if(this.isInvalid(res)) { return null; }
        return res;
    }

    parseCode(text:string)
    {

        // A cheap early exit: unbalanced parentheses cannot parse. The old version built two extra
        // copies of the whole program to count them.
        let numOpenDelimiters = 0;
        let numClosingDelimiters = 0;
        for(let i = 0; i < text.length; i++)
        {
            if(text[i] == "(") { numOpenDelimiters++; }
            else if(text[i] == ")") { numClosingDelimiters++; }
        }
        if(numOpenDelimiters != numClosingDelimiters) { return null; }
        
        const textSplit = text.split(/[\n]/);
        const p = Parser;
        p.setLexer(this);

        const statements = [];
        let invalid = false;
        let lineNumber = 0;
        for(let txt of textSplit)
        {
            lineNumber += 1;
            if(this.isEmptyLine(txt)) { 
                statements.push(new EmptyLine(txt, lineNumber)); 
                continue; 
            }

            
            // Tabs count as one indentation step (two columns by default). Only the first tab used to
            // be replaced, so a second tab in the indentation broke the block structure.
            if(txt.includes("\t")) { txt = txt.replace(/\t/g, Config.tabCharacter.repeat(Config.tabSize)); }
            
            // find first non-whitespace character
            const indent = txt.search(/\S/);
            txt = txt.slice(indent);
            const spaceAfter = txt.length - txt.trim().length;
            txt = txt.trim();

            // @NOTE: this is the only thing that actually calls the parser from outside
            const res = p.statement(txt);
            const invalidResult = ((!res.length) || (res[1] != ""));
            if(invalidResult) { invalid = true; break; }

            const statement = res[0];
            statements.push(statement);
            statement.setSpaceBefore(indent);
            statement.setSpaceAfter(spaceAfter);
            statement.setLineNumber(lineNumber);
        }

        if(invalid) { return null; }

        const indentation = [0];
        let curBlock = new Block(this);

        for(let i = 0; i < statements.length; i++)
        {
            const curInd = indentation[indentation.length - 1];
            let nextInd = curInd;
            const endOfFile = (i >= (statements.length - 1));

            // ensure we "de-dent" properly, all the way down to 0, at end of file
            // (@ANNOYING BUG: If you don't, ending the code with _any_ indented line will destroy everything before it)
            // otherwise, if the next line has some indentation (not empty), read it
            if(endOfFile) { nextInd = 0; } 
            else  { 
                const nextIsNewLine = statements[i+1] instanceof EmptyLine;
                if(!nextIsNewLine) { nextInd = statements[i+1].getSpaceBefore(); }
            }

            const goDeeper = (nextInd > curInd);
            if(goDeeper) { 
                indentation.push(nextInd); 

                const b = new Block(this);
                b.setParentBlock(curBlock);
                b.setHeader(statements[i]);
                curBlock = b;
                continue;
            }

            curBlock.addStatement(statements[i]);

            // Dedent to the nearest level we actually know. The old version looked up the exact
            // indentation in the stack and popped everything when it was not there (a line indented
            // with a tab after a 4-space block), which left `curBlock` null and crashed the parser.
            const goBack = (nextInd < curInd);
            if(goBack)
            {
                while(indentation.length > 1 && indentation[indentation.length-1] > nextInd)
                {
                    indentation.pop();
                    curBlock = curBlock.getParentBlock();
                }
                continue;
            }
        }

        return curBlock;
    }
}