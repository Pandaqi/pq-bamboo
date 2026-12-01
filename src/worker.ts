// The parsing half of pq-bamboo, for a Web Worker.
//
// The page posts `JSON.stringify({ id, code, config })` and receives
// `JSON.stringify({ id, result, feedback, text })` back (or `{ id, invalid: true }`).
// Keeping this in the package (instead of a hand-written importScripts shim on the website) means the
// worker always runs the same version as the page, and needs no injected script URL.
import Lexer from "./lexer";
import Config from "./config";

const escapeHTML = (text:any) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function displayFeedback(cfg: any, fb: any[], res: any)
{
    let str = "";
    if(fb.length <= 0) { return str; }

    if(cfg.fb.result)
    {
        str += res.print().print({ header: "Result", class: "bamboo-final-result" });
    }

    let shown = 0;
    for(const feedback of fb)
    {
        if(feedback.is("log") && !cfg.fb.log) { continue; }
        if(feedback.is("keyword") && !cfg.fb.keyword) { continue; }
        if(feedback.is("parser") && !cfg.fb.parser) { continue; }
        if(feedback.is("comment") && !cfg.fb.comment) { continue; }
        if((feedback.isLiteral() || feedback.isBag()) && !cfg.fb.value) { continue; }

        if(shown >= Config.maxFeedback)
        {
            str += "<div class='bamboo-feedback bamboo-feedback-truncated'>Output shortened after " + Config.maxFeedback + " lines.</div>";
            break;
        }

        str += feedback.print();
        shown += 1;
    }

    return str;
}

const scope = self as any;
scope.addEventListener("message", (ev: MessageEvent) =>
{
    const data = JSON.parse(ev.data);
    const id = data.id;
    const code = data.code;
    const config = data.config;

    // A crash used to leave the page on "Executing ..." until the next keystroke.
    try
    {
        const lexer = new Lexer(config);
        const tree = lexer.parse(code);
        if(lexer.isInvalid(tree))
        {
            scope.postMessage(JSON.stringify({ id: id, invalid: true }));
            return;
        }

        const text = tree.toString();
        const res = tree.toResult();
        const feedback = displayFeedback(config, tree.getFeedback(), res);
        scope.postMessage(JSON.stringify({ id: id, result: res, feedback: feedback, text: text }));
    }
    catch(err)
    {
        const message = escapeHTML(err && (err as any).message ? (err as any).message : err);
        scope.postMessage(JSON.stringify({
            id: id,
            invalid: true,
            feedback: "<div class='bamboo-feedback bamboo-feedback-error'>Parsing crashed: " + message + "</div>"
        }));
    }
}, false);

export {};
