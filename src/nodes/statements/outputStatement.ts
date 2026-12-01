import Value from "../value";
import Keyword from "../names/keyword";
import { loopControl } from "../../helpers/loopControl";

// `output` returns the last value of the machine. `output VALUE` returns that value instead, which is
// what people write first when they come from another language.
export default class OutputStatement
{
    keyword: Keyword;
    value: any;

    constructor(k:Keyword, v:any = null)
    {
        this.keyword = k;
        this.value = v;
    }

    toString()
    {
        return "<span class='output-statement'>"
                + this.keyword.toString()
                + (this.value ? this.value.toString() : "")
                + "</span>";
    }

    toResult()
    {
        // The value has to survive the trip through the blocks in between, exactly like a skip count.
        loopControl.output = this.hasValue() ? this.getValue() : null;
        return new Value("output", "keyword");
    }

    hasValue()
    {
        return !!this.value;
    }

    getValue()
    {
        if(!this.value) { return null; }
        return this.value.toResult();
    }
}
