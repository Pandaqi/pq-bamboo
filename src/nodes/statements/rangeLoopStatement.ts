import Value from "../value";
import Keyword from "../names/keyword";
import Config from "../../config";

// `repeat A to B`: loops once for every whole number from A to B, with the current number available
// as `bamboo value`.
export default class RangeLoopStatement
{
    keyword1: Keyword;
    from: any;
    keyword2: Keyword;
    to: any;

    constructor(k1:Keyword, from:any, k2:Keyword, to:any)
    {
        this.keyword1 = k1;
        this.from = from;
        this.keyword2 = k2;
        this.to = to;
    }

    toString()
    {
        return "<span class='loop-statement'>"
                + this.keyword1.toString()
                + this.from.toString()
                + this.keyword2.toString()
                + this.to.toString()
                + "</span>";
    }

    toResult()
    {
        return new Value(this.keyword1.toString(), "keyword");
    }

    getBounds()
    {
        const from = Math.ceil(parseFloat(this.from.toResult().toResult()));
        const to = Math.floor(parseFloat(this.to.toResult().toResult()));
        if(isNaN(from) || isNaN(to)) { return null; }
        return [from, to];
    }

    getLoopCount()
    {
        const bounds = this.getBounds();
        if(!bounds) { return 0; }
        return Math.min(Math.max(0, bounds[1] - bounds[0] + 1), Config.maxLoopCount);
    }

    getLoopValue(index:number)
    {
        const bounds = this.getBounds();
        if(!bounds) { return new Value(); }
        return new Value(Math.min(bounds[1], bounds[0] + index), "number");
    }
}
