import Lexer from "../../lexer";
import BagName from "../names/bagName";
import Keyword from "../names/keyword";
import Variable from "../names/variable"
import Bag from "../dataTypes/bag";
import Value from "../value";

export default class BagPop 
{
    lexer: Lexer;
    keyword1: Keyword;
    key: any;
    keyword2: Keyword;
    keyword3: Keyword;
    bagName: BagName;
    
    constructor(l:Lexer, k1:Keyword, key:any, k2:Keyword, k3:Keyword, b:BagName)
    {
        this.lexer = l;
        this.keyword1 = k1;
        this.key = key; // this is optional, only for named bags
        this.keyword2 = k2;
        this.keyword3 = k3;
        this.bagName = b;
    }

    toString()
    {
        return "<span class='bag-push'>"
                + this.keyword1.toString()
                + (this.key ? this.key.toString() : "")
                + this.keyword2.toString()
                + this.keyword3.toString()
                + this.bagName.toString()
                + "</span>";
    }

    // @IMPROV: now I often do a manual check if something is a variable and then call "toKey()"
    // Is there _some way_ to integrate this with everything, so I can just call "toKey" on anything?
    toResult()
    {
        const name = this.bagName.toOriginalString();
        const bagObject = this.lexer.getMemory().get(name);
        if(!(bagObject instanceof Bag))
        {
            return new Value("Can't take from **" + name + "**: it is not a bag", "error");
        }

        if(this.key) { 
            const isVariable = (this.key instanceof Variable);
            let keyResult = "";
            if(isVariable) { keyResult = this.key.toKey(); }
            else { keyResult = this.key.toResult().toOriginalString(); }
            return bagObject.removeValueByKey(keyResult); 
        }
        return bagObject.pop();
    }
}