import BagName from "../names/bagName";
import Value from "../value"

export default class Bag 
{
    name: string
    content: Record<string,any>;
    label = "";

    constructor(n:string)
    {
        this.name = n;
        this.content = {};
    }

    // A bag can be an entry in another bag, and `NAME means bag` needs somewhere to keep that name.
    setLabel(l:string)
    {
        this.label = l;
    }

    getLabel()
    {
        return this.label;
    }

    // @TODO: a function to check if it's numbered? Default to an _Array_, but switch once we receive our first named value?

    clone()
    {
        const b = new Bag(this.name);
        b.setLabel(this.label);
        b.setContent(this.content);
        return b;
    }

    // A bag passed into a machine must not share its entries with the caller: `add ... to bag` inside
    // the machine used to change the caller's bag as well.
    cloneDeep(seen = new Map<Bag,Bag>())
    {
        if(seen.has(this)) { return seen.get(this); }

        const b = new Bag(this.name);
        b.setLabel(this.label);
        seen.set(this, b);

        const content = this.isArray() ? [] : {};
        for(const [key, value] of Object.entries(this.content))
        {
            content[key] = (value instanceof Bag) ? value.cloneDeep(seen) : this.cloneEntry(value);
        }
        b.setContent(content);
        return b;
    }

    print(lineNumber:number)
    {
        return new Value(this.toLogString(), "bag").print(lineNumber);
    }

    toLogString()
    {            
        const sections = [];
        for(const [key, value] of Object.entries(this.content))
        {
            // entries are Value/Bag objects; printing the object itself used to dump highlight markup
            const text = (value && typeof value == "object" && typeof value.toLogString == "function") ? value.toLogString() : value;
            sections.push(key + " => " + text);
        }

        return "[" + sections.join(", ") + "]";
    }
    
    // @NOTE: Only Bag and Value objects are "end points" => they don't call toResult automatically.
    toResult()
    {
        return this;
    }

    isKeyword(k) { return false; }
    getKeyword() { return null; }
    isTrue() { return this.getSizeNumber() > 0; }
    isError() { return false; }
    isBool() { return false; }
    isNumber() { return false; }
    isString() { return false; }

    setContent(dict)
    {
        this.content = dict;
    }

    addValue(val: any)
    {
        // A numbered bag stays a real array; a label on the value does not turn it into an object
        // with a stray string property.
        if(this.isArray()) { this.content.push(val); return val; }

        let key = Object.keys(this.content).length;
        if(val.getLabel && val.getLabel()) { key = val.getLabel(); }
        this.content[key] = val;
        return val;
    }

    removeValueByKey(key: string)
    {
        const errorVal = new Value("Bag **" + this.name + "** doesn't have key **" + key + "**", "error");
        if(this.isArray())
        {
            const keyMod = parseInt(key);
            if(!isNaN(keyMod) && keyMod >= 0 && keyMod < this.content.length) { return this.content.splice(keyMod, 1)[0]; }
            return errorVal;
        }

        key = key + "";
        
        if(!(key in this.content)) { return errorVal; }
        const val = this.content[key];
        delete this.content[key];
        return val;
    }

    push(val:any, key:string = undefined)
    {
        if(this.isArray()) { this.content.push(val); return val; }
        if(!key) { this.addValue(val); return val; }
        this.content[key] = val;
        return val;
    }

    pop()
    {
        if(this.isEmpty()) { return new Value(); }
        if(this.isArray()) { return this.content.pop(); }
        const keys = Object.keys(this.content);
        const lastKey = keys[keys.length - 1];
        const val = this.content[lastKey];
        delete this.content[lastKey];
        return val;
    }

    getValue(key:string)
    {
        const errorVal = new Value("Bag **" + this.name + "** doesn't have key **" + key + "**", "error");
        if(this.isArray())
        {
            const keyMod = parseInt(key);
            if(isNaN(keyMod) || keyMod < 0 || keyMod >= this.content.length) { return errorVal; }
            return this.content[keyMod];
        }

        key = key + ""; // @NOTE: if it's not an array, all keys will be string indexed
        if(!Object.keys(this.content).includes(key)) { return errorVal; }
        return this.content[key];
    }

    isEmpty()
    {
        return this.getSizeNumber() <= 0;
    }

    getSize()
    {
        let length = Object.keys(this.content).length;
        if(this.isArray()) { length = this.content.length; }
        return new Value(length, "number"); 
    }

    getSizeNumber()
    {
        return this.getSize().toResult() as number;
    }

    getLabels()
    {
        const b = new Bag(this.name + "-labels");
        b.setContent(this.getKeysRaw());
        return b;
    }

    getItems()
    {
        const b = new Bag(this.name + "-items");
        b.setContent(this.getValuesRaw());
        return b;
    }

    isArray()
    {
        return Array.isArray(this.content);
    }

    isObject()
    {
        return (typeof this.content === 'object');
    }

    getKeysRaw()
    {
        const arr = [];
        if(this.isArray())
        {
            for(let i = 0; i < this.content.length; i++)
            {
                arr.push(i);
            }
        } else {
            for(const key of Object.keys(this.content))
            {
                arr.push(new Value(key, "string"));
            }
        }
        return arr;
    }
    
    getValuesRaw()
    {
        if(this.isArray()) { return this.content; }
        return Object.values(this.content);
    }

    getFirst()
    {
        if(this.getSizeNumber() <= 0) { return new Value(); }
        const keys = Object.keys(this.content);
        return this.cloneEntry(this.content[keys[0]]);
    }

    getLast()
    {
        if(this.getSizeNumber() <= 0) { return new Value(); }
        const keys = Object.keys(this.content);
        return this.cloneEntry(this.content[keys[keys.length - 1]]);
    }

    // Entries are Value/Bag objects, but a bag built by hand (or by an operator) may hold a raw atom.
    cloneEntry(entry:any)
    {
        if(entry && typeof entry == "object" && typeof entry.clone == "function") { return entry.clone(); }
        return entry;
    }
}