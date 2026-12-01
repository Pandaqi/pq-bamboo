import ParamList from "./functions/paramList";
import Block from "./structure/block";
import Value from "./value";
import Bag from "./dataTypes/bag";
import Config from "../config";

// Machines take values, not references: a parameter is a copy, so changing it cannot reach back into
// the caller's variable (which is what the documentation promises).
const copyValue = (value:any) =>
{
    if(value instanceof Bag) { return value.cloneDeep(); }
    if(value instanceof Value) { return value.clone(); }
    return value;
};

export default class Function 
{
    name: string;
    block: Block;
    memory: Record<string,any>;

    constructor(n:string, b:Block, m:Record<string,any> = {})
    {
        this.name = n;
        this.block = b;
        this.memory = m;
    }

    call(paramsList:ParamList)
    {
        const functionStatement = this.block.header.getDefinition();
        const paramNames = functionStatement.getParamsAsList(true);
        const paramValues = paramsList.getParamsAsList(false);
        const lexer = this.block.getLexer();

        if(lexer.callDepth >= Config.maxCallDepth)
        {
            return new Value("Machine **" + this.name + "** is nested too deeply (endless recursion?)", "error");
        }

        // A fresh scope per call. Writing the parameters into the definition's memory (as this used
        // to) meant a recursive call overwrote the parameters of the call it came from.
        const callMemory = {};
        const certainValues = Math.min(paramNames.length, paramValues.length);
        for(let i = 0; i < certainValues; i++)
        {
            callMemory[paramNames[i]] = copyValue(paramValues[i]);
        }

        const definitionMemory = this.block.memory;
        this.block.memory = callMemory;
        lexer.callDepth += 1;

        try
        {
            return this.block.toResult(true);
        }
        finally
        {
            lexer.callDepth -= 1;
            this.block.memory = definitionMemory;
        }
    }
}
