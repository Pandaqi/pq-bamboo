// Side-effect entry for a plain <script> tag: puts the whole library on `globalThis.PQ_BAMBOO`
// and initializes the code blocks on the page.
import * as PQ from "./index";
import "./auto";

const root = globalThis as any;
root.PQ_BAMBOO = Object.assign(root.PQ_BAMBOO ?? {}, PQ);

export {};
