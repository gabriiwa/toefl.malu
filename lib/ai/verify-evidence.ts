export class AiValidationError extends Error {}

const normalize = (value:string) => value.toLowerCase().normalize('NFKC').replace(/[“”‘’]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();
function collectQuotedSpans(evaluation:unknown):string[]{
 if(!evaluation||typeof evaluation!=='object')return [];
 const value=evaluation as Record<string,unknown>; const spans:string[]=[];
 for(const item of Array.isArray(value.correctedPhrases)?value.correctedPhrases:[]){if(item&&typeof item==='object'&&typeof (item as Record<string,unknown>).original==='string')spans.push(String((item as Record<string,unknown>).original));}
 for(const item of Array.isArray(value.sentenceCorrections)?value.sentenceCorrections:[]){if(item&&typeof item==='object'&&typeof (item as Record<string,unknown>).original==='string')spans.push(String((item as Record<string,unknown>).original));}
 for(const item of Array.isArray(value.rubricEvidence)?value.rubricEvidence:[]){if(item&&typeof item==='object'&&typeof (item as Record<string,unknown>).evidence==='string')spans.push(String((item as Record<string,unknown>).evidence));}
 return spans.filter((span)=>normalize(span).length>0);
}
export function assertEvidenceGrounded(evaluation:unknown,sourceText:string):void{
 const haystack=normalize(sourceText);
 for(const quote of collectQuotedSpans(evaluation))if(!haystack.includes(normalize(quote)))throw new AiValidationError(`Evaluator quoted text not present in the student's response: "${quote}"`);
}
