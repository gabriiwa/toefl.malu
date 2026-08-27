export type WordAlignment={accuracy:number;missingWords:string[];addedWords:string[];orderErrors:number;matchedWords:number;referenceWords:number};
const tokens=(value:string)=>value.toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
export function alignWords(reference:string,response:string):WordAlignment{
 const expected=tokens(reference),actual=tokens(response); const rows=expected.length+1,cols=actual.length+1;
 const dp=Array.from({length:rows},()=>Array<number>(cols).fill(0));
 for(let i=0;i<rows;i++)dp[i][0]=i; for(let j=0;j<cols;j++)dp[0][j]=j;
 for(let i=1;i<rows;i++)for(let j=1;j<cols;j++)dp[i][j]=expected[i-1]===actual[j-1]?dp[i-1][j-1]:Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+1);
 const missingWords:string[]=[],addedWords:string[]=[]; let matchedWords=0,i=expected.length,j=actual.length;
 while(i>0||j>0){
  if(i>0&&j>0&&expected[i-1]===actual[j-1]&&dp[i][j]===dp[i-1][j-1]){matchedWords++;i--;j--;continue;}
  if(i>0&&dp[i][j]===dp[i-1][j]+1){missingWords.unshift(expected[i-1]);i--;continue;}
  if(j>0&&dp[i][j]===dp[i][j-1]+1){addedWords.unshift(actual[j-1]);j--;continue;}
  if(i>0&&j>0){missingWords.unshift(expected[i-1]);addedWords.unshift(actual[j-1]);i--;j--;}
 }
 const sharedExpected=expected.filter((word)=>actual.includes(word)); const sharedActual=actual.filter((word)=>expected.includes(word));
 const orderErrors=sharedExpected.reduce((count,word,index)=>count+(sharedActual[index]&&sharedActual[index]!==word?1:0),0);
 return{accuracy:expected.length?matchedWords/expected.length:0,missingWords,addedWords,orderErrors,matchedWords,referenceWords:expected.length};
}
