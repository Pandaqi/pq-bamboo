import Value, { ValueSegment } from "../nodes/value";

interface FeedbackPrintParams
{
    header?: string
    class?: string
}

const escapeHTML = (text:string) =>
{
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
};

export { Feedback, FeedbackPrintParams }
export default class Feedback 
{
    value: string;
    type: string;
    lineNumber: number;
    segments: ValueSegment[];

    constructor(valueNode:Value, lineNumber:number)
    {
        this.value = valueNode.value.toString();
        this.type = valueNode.type;
        this.lineNumber = lineNumber;
        this.segments = valueNode.getSegments ? valueNode.getSegments() : null;
    }

    printPretty(text:string)
    {
        text = text.replace(/\_(.*?)\_/g, "<em>$1</em>");
        text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
        return text;
    }

    capitalize(text:string)
    {
        return text.slice(0,1).toUpperCase() + text.slice(1);
    }

    print(params:FeedbackPrintParams = {})
    {
        // Values glued together keep their own colors. Each piece is escaped text, never markup that
        // ended up inside the string value itself.
        let str = this.printPretty(escapeHTML(this.value));
        if(this.segments && this.segments.length > 0)
        {
            str = this.segments.map((segment) => {
                return "<span class='value " + segment.type + "'>" + this.printPretty(escapeHTML(segment.value)) + "</span>";
            }).join("");
        }
        let lineNum = "<span class='line-num'>" + this.lineNumber + "</span>"
        if(!this.lineNumber) { lineNum = ""; }

        let header = params.header || this.capitalize(this.type)
        header += " > ";

        let cssClass = "bamboo-feedback-" + this.type;
        if(params.class) { cssClass += " " + params.class; }

        return "<div class='bamboo-feedback'>"
                + "<div class='" + cssClass + "'>"
                + lineNum
                + header
                + str
                + "</div>"
                + "</div>"
    }

    is(type:string)
    {
        return this.type == type;
    }

    isLiteral()
    {
        return this.type == "bool" || this.type == "number" || this.type == "string"
    }

    isBag()
    {
        return this.type == "bag"
    }
}
