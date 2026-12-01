import Delimiter from "../delimiter";
import Label from "./label";
import { getValueForKey } from "../../helpers/valueAccess";

export default class VariableIndexed 
{
    // Any node that evaluates to a value: a variable, a literal, a bracketed expression, a function
    // call or a bamboo global.
    variable: any;
    delimiter: Delimiter;
    label: Label;
    
    constructor(v:any, p:Delimiter, l:Label)
    {
        this.variable = v;
        this.delimiter = p;
        this.label = l;
    }

    toString()
    {
        return "<span class='variable-indexed'>"
                + this.variable.toString()
                + this.delimiter.toString()
                + this.label.toString()
                + "</span>";
    }

    toResult()
    {
        const key = this.label.toKey();
        return getValueForKey(this.variable.toResult(), key, this.variable.toOriginalString ? this.variable.toOriginalString() : "value");
    }
}