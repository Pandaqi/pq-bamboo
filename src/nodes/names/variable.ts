import Lexer from "../../lexer";
import { getValueForKey } from "../../helpers/valueAccess";

export default class Variable 
{
    lexer: Lexer;
    value: any;

    constructor(l:Lexer, v:any)
    {
        this.lexer = l;
        this.value = v;
    }

    toString()
    {
        return "<span class='variable'>" + this.value.toString() + "</span>";
    }

    toResult()
    {
        return this.getMemory().get(this.value);
    }

    existsInMemory()
    {
        return this.getMemory().has(this.value);
    }

    isReservedKeyword()
    {
        return ["size", "labels", "items"].includes(this.toOriginalString());
    }

    toKey()
    {
        if(this.isReservedKeyword()) { return this.toOriginalString(); }
        if(this.existsInMemory()) { return this.toResult().toResult(); }
        return this.toOriginalString();
    }

    getLabel(key:any)
    {
        return getValueForKey(this.toResult(), key, this.toOriginalString());
    }

    toOriginalString()
    {
        return this.value;
    }

    getMemory()
    {
        return this.lexer.memory;
    }
}