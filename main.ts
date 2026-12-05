import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const CAP=8000; // deterministic per-instance search-node budget (work-based, never clock)
let used=0; // nodes used across all instances this run; GLOBAL caps total work
const GLOBAL=35000; // hard total-work bound so the whole set stays well inside 60s
function clue(s){s=(s||'').trim();return !s||s==='0'?[]:s.split(/\s+/).map(Number);}
// Solve one puzzle; returns solution text.
function solve(W,H,RC,CC){
  const N=H*W,g=new Int8Array(N),K0=40;
  const pre=new Uint8Array(71*(K0+1)),suf=new Uint8Array(71*(K0+1));
  const line=new Int8Array(70),res=new Int8Array(70),cov=new Int8Array(70),pe=new Int16Array(71);
  let nodes=0;
  // Exact line solve: line[0..n) holds 0 unk/1 fill/2 empty; res[] gets forced cells; false = infeasible.
  function ls(c,n){
    const k=c.length,K=k+1;
    for(let i=0;i<=n;i++)for(let j=0;j<=k;j++)pre[i*K+j]=suf[i*K+j]=0;
    pe[0]=0;for(let i=0;i<n;i++)pe[i+1]=pe[i]+(line[i]===2?1:0);
    pre[0]=1;
    for(let i=1;i<=n;i++)pre[i*K]=pre[(i-1)*K]&&line[i-1]!==1?1:0;
    for(let j=1;j<=k;j++)for(let i=1;i<=n;i++){
      let v=0;
      if(pre[(i-1)*K+j]&&line[i-1]!==1)v=1;
      else{const b=c[j-1];
        if(i>=b){const s=i-b;
          if(pe[i]-pe[s]===0){if(s===0)v=j===1?1:0;else if(line[s-1]!==1&&pre[(s-1)*K+j-1])v=1;}
        }
      }
      pre[i*K+j]=v;
    }
    if(!pre[n*K+k])return false;
    for(let j=0;j<=k;j++)suf[n*K+j]=j===k?1:0;
    for(let i=0;i<=n;i++)suf[i*K+k]=1;
    for(let j=k-1;j>=0;j--)for(let i=n-1;i>=0;i--){
      let v=0;const b=c[j],e=i+b;
      if(line[i]!==1&&suf[(i+1)*K+j])v=1;
      else if(e<=n&&pe[e]-pe[i]===0){
        if(e===n)v=j===k-1?1:0;else if(line[e]!==1&&suf[(e+1)*K+j+1])v=1;
      }
      suf[i*K+j]=v;
    }
    cov.fill(0);
    for(let j=0;j<k;j++){const b=c[j];
      for(let s=0;s+b<=n;s++){const e=s+b;
        if(pe[e]-pe[s]!==0)continue;
        if(s>0&&(line[s-1]===1||!pre[(s-1)*K+j]))continue;
        if(s===0&&j!==0)continue;
        if(e<n&&(line[e]===1||!suf[(e+1)*K+j+1]))continue;
        if(e===n&&j!==k-1)continue;
        for(let t=s;t<e;t++)cov[t]=1;
      }
    }
    for(let p=0;p<n;p++){
      let ce=0;
      for(let j=0;j<=k;j++)if(pre[p*K+j]&&suf[(p+1)*K+j]){ce=1;break;}
      const cf=cov[p];
      if(!ce&&!cf)return false;
      res[p]=cf&&!ce?1:ce&&!cf?2:0;
    }
    return true;
  }
  function prop(gg,rows,cols){
    const rq=[],cq=[],ir=new Uint8Array(H),ic=new Uint8Array(W);
    const pR=r=>{if(!ir[r]){ir[r]=1;rq.push(r);}};
    const pC=c=>{if(!ic[c]){ic[c]=1;cq.push(c);}};
    for(const r of rows)pR(r);for(const c of cols)pC(c);
    while(rq.length||cq.length){
      while(rq.length){const r=rq.pop();ir[r]=0;
        for(let c=0;c<W;c++)line[c]=gg[r*W+c];
        if(!ls(RC[r],W))return false;
        for(let c=0;c<W;c++){const v=res[c];if(v&&!gg[r*W+c]){gg[r*W+c]=v;pC(c);}}
      }
      while(cq.length){const c=cq.pop();ic[c]=0;
        for(let r=0;r<H;r++)line[r]=gg[r*W+c];
        if(!ls(CC[c],H))return false;
        for(let r=0;r<H;r++){const v=res[r];if(v&&!gg[r*W+c]){gg[r*W+c]=v;pR(r);}}
      }
    }
    return true;
  }
  // DFS: branch on the most-constrained unknown cell (row+col unknowns),
  // filled first (density > 1/2). Deterministic order throughout.
  function dfs(gg,dr,dc){
    if(++nodes>CAP)return null;
    if(++used>GLOBAL)return null;
    if(!prop(gg,dr,dc))return null;
    const ru=new Int16Array(H),cu=new Int16Array(W);
    for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(!gg[r*W+c]){ru[r]++;cu[c]++;}
    let br=-1,bc=-1,best=1e9;
    for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(!gg[r*W+c]){const s=ru[r]+cu[c];if(s<best){best=s;br=r;bc=c;}}
    if(br<0)return gg;
    for(const v of [1,2]){const h=gg.slice();h[br*W+bc]=v;const s=dfs(h,[br],[bc]);if(s)return s;}
    return null;
  }
  const allR=Array.from({length:H},(_,i)=>i),allC=Array.from({length:W},(_,i)=>i);
  const out=dfs(g,allR,allC);
  const fin=out||g;
  let s='';
  for(let r=0;r<H;r++){for(let c=0;c<W;c++)s+=fin[r*W+c]===1?'#':'.';s+='\n';}
  return s;
}
for(const id of readdirSync(I).sort()){
  const t=readFileSync(join(I,id,'puzzle.txt'),'utf8').split('\n');
  const [W,H]=t[0].trim().split(/\s+/).map(Number);
  const RC=[],CC=[];
  for(let r=0;r<H;r++)RC.push(clue(t[1+r]));
  for(let c=0;c<W;c++)CC.push(clue(t[1+H+c]));
  mkdirSync(join(O,id),{recursive:true});
  writeFileSync(join(O,id,'solution.txt'),solve(W,H,RC,CC));
}
