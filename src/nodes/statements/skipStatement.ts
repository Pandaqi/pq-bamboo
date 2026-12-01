import Value from "../value";
import Keyword from "../names/keyword";
import { loopControl } from "../../helpers/loopControl";

// `skip` jumps to the next iteration; `skip 3` jumps ahead three iterations.
export default class SkipStatement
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
        return "<span class='skip-statement'>"
                + this.keyword.toString()
                + (this.value ? this.value.toString() : "")
                + "</span>";
    }

    toResult()
    {
        loopControl.skip = this.getCount();
        return new Value("skip", "keyword");
    }

    getCount()
    {
        if(!this.value) { return 1; }
        const count = parseInt(this.value.toResult().toResult());
        if(isNaN(count) || count < 1) { return 1; }
        return count;
    }
}
