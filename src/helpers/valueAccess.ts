import Bag from "../nodes/dataTypes/bag";
import Value from "../nodes/value";

// Everything Bamboo can write as `X's KEY`: a bag's entry, a string's size or character, a number's
// size. It used to live on Variable only, so `"hello"'s size` could not work.
export const getValueForKey = (val:any, keyNode:any, sourceLabel:string = "value") =>
{
    let key = keyNode;
    const keyIsObject = (key instanceof Value);
    if(keyIsObject) { key = key.toOriginalString(); }

    if(key == "size") { return val.getSize(); }
    if(key == "labels") { return val.getLabels(); }
    if(key == "items") { return val.getItems(); }

    if(val instanceof Bag) { return val.getValue(key); }

    if(val.getType && val.getType() == "string")
    {
        let stringIndex = key;
        if(keyIsObject && keyNode.getType() == "number") { stringIndex = keyNode.toResult(); }

        const text = val.toResult();
        const indexByString = isNaN(stringIndex);
        if(indexByString) { return new Value(text.indexOf(stringIndex), "number"); }

        const index = parseInt(stringIndex);
        if(index < 0 || index >= text.length)
        {
            const shown = (sourceLabel == "value") ? ("\"" + text + "\"") : sourceLabel;
            return new Value("Index **" + index + "** is outside **" + shown + "** (size " + text.length + ")", "error");
        }
        return new Value(text.at(index), "string");
    }

    const canIndex = Array.isArray(key) || (typeof key === 'object');
    if(canIndex) { return val[key]; }

    return new Value("Can't access **" + key + "** on **" + sourceLabel + "**", "error");
}
