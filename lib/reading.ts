/** Bounded plain-text excerpt, independent of CSS clipping; keeps whole words. */
export function workExcerpt(content: string, limit = 240) {
 const plain=content.replace(/\s+/g," ").trim();
 const sentences=plain.match(/[^.!?]+[.!?]+(?:\s|$)/g);
 const opening=sentences?.slice(0,2).join("").trim();
 if(opening && opening.length<=limit) return opening+(opening.length<plain.length ? " …" : "");
 if(plain.length<=limit)return plain;
 const cut=plain.slice(0,limit);const space=cut.lastIndexOf(" ");
 return cut.slice(0,space>limit/2?space:limit).trimEnd()+"…";
}
export function readingMinutes(content:string){return Math.max(1,Math.ceil(content.trim().split(/\s+/).length/200));}
