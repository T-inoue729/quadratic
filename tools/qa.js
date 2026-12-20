/* 数学ドリル 自動チェック   使い方:  node tools/qa.js
   index.html の問題生成器とグラフの計算を、ブラウザなしで繰り返し動かして確かめる。 */
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const mk=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:(k==='clientWidth'||k==='clientHeight')?300:mk(),apply:()=>mk(),set:()=>true});
const store={};
const ctx={document:{querySelector:()=>mk(),querySelectorAll:()=>[],documentElement:{},createElement:()=>mk(),body:mk()},getComputedStyle:()=>({getPropertyValue:()=>'#000'}),
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},window:{devicePixelRatio:1,addEventListener(){}},addEventListener(){},
  requestAnimationFrame(){},cancelAnimationFrame(){},navigator:{},location:{protocol:'https:'},scrollTo(){},setTimeout(){},Math,console};
vm.createContext(ctx);
scripts.forEach(s=>vm.runInContext(s,ctx));
const N=+process.argv[2]||2000;
const report=vm.runInContext(`(function(N){
 const bad=[];const note=(k,m)=>{if(bad.length<15)bad.push(k+': '+m)};
 const near=(x,y)=>Math.abs(x-y)<1e-9;
 const brute=(a,p,q,L,R)=>{const f=x=>a*(x-p)**2+q;let mx=-1e18,mn=1e18;for(let i=0;i<=4000;i++){const x=L+(R-L)*i/4000,y=f(x);mx=Math.max(mx,y);mn=Math.min(mn,y)}return [mx,mn]};
 const rnd=(a,b)=>a+Math.random()*(b-a),pk=x=>x[Math.floor(Math.random()*x.length)];
 let checks=0;
 /* 1. 最大・最小の計算を、細かく刻んだ総当たりと比べる */
 for(let i=0;i<N;i++){const a=pk([1,2,-1,-2,.5,-.5]),p=rnd(-5,9),q=rnd(-5,5),L=rnd(-5,8),R=L+rnd(.5,6),[mx,mn]=mm(a,p,q,L,R),[bx,bn]=brute(a,p,q,L,R);checks++;
   if(Math.abs(mx-bx)>1e-3*Math.max(1,Math.abs(bx))||Math.abs(mn-bn)>1e-3*Math.max(1,Math.abs(bn)))note('mm','a='+a+' p='+p+' L='+L+' R='+R)}
 /* 2. 場合分けの表の「いまの行」が、総当たりの結果と合うか */
 for(const m of [1,2,3])for(let i=0;i<N/2;i++){setMode(m);const a=pk([1,2,-1,-2]),q=Math.round(rnd(-3,3)),p=rnd(-4,8)+.0123;
   if(m===1)S={a,p,q,L:rnd(-4,1)+.0371,R:rnd(2,7)+.0371};else if(m===2){const L=rnd(-4,5)+.0371;S={a,p,q,L,R:L+rnd(1,4)+.0113}}else{const L=rnd(-3,2)+.0371;S={a,p,q,L,R:L+rnd(.5,7)+.0113}}
   const c=cases(S),row=c.rows.find(r=>r.on);checks++;
   if(!row){note('table','現在の行がない mode'+m);continue}
   const f=x=>a*(x-S.p)**2+q,v=[f(S.L),f(S.R)],inr=S.p>=S.L&&S.p<=S.R;if(inr)v.push(q);
   const mx=Math.max(...v),mn=Math.min(...v);
   const kinds=val=>{const k=[];if(near(f(S.L),val))k.push('左端');if(near(f(S.R),val))k.push('右端');if(inr&&near(q,val))k.push('頂点');return k};
   const kd=t=>(t.match(/（(頂点|左端|右端)）/)||[])[1];
   if(!kinds(mn).includes(kd(row.mn)))note('table','最小の場所が違う mode'+m+' '+JSON.stringify(S)+' '+row.mn);
   if(!kinds(mx).includes(kd(row.mx)))note('table','最大の場所が違う mode'+m+' '+JSON.stringify(S)+' '+row.mx)}
 /* 3. 各単元の問題 */
 const per={};
 for(const k of ['v','f','m1','m2','m3','t','r']){per[k]=0;for(let i=0;i<N;i++){let q;try{q=gen(k)}catch(e){note(k,'例外 '+e.message);break}per[k]++;checks++;
   const txt=q.h+' '+q.e+' '+q.o.join(' ');
   if(q.o.length!==4||new Set(q.o).size!==4)note(k,'選択肢が4つで重複なし、ではない: '+q.o.join(' | '));
   if(!(q.a>=0&&q.a<4))note(k,'正解の番号が不正');
   if(/undefined|NaN|Infinity/.test(txt))note(k,'表示の崩れ: '+txt.slice(0,80));
   if(q.g){const S2=q.g.S;for(const key of ['p','L','R'])if(S2[key]<-5||S2[key]>9)note(k,'グラフの範囲外 '+key+'='+S2[key]);if(S2.q<-5||S2.q>5)note(k,'q が範囲外 '+S2.q);if(Math.abs(S2.a)>2)note(k,'a が範囲外');if(!(S2.L<S2.R))note(k,'L<R でない')}
   const z=q.qa;if(!z)continue;
   if(z.r===1){const f=x=>z.al*x*x-2*z.al*z.p*x+z.aT;const [bx,bn]=brute(z.al,z.p,z.aT-z.al*z.p*z.p,z.L,z.R);const ext=z.tt==='最大'?bx:bn;if(Math.abs(ext-z.M)>1e-3)note(k,'逆問題1の答えが合わない '+JSON.stringify(z))}
   else if(z.r===2){const [bx,bn]=brute(z.a,z.p,z.q,z.L,z.R);const ext=z.tt==='最大'?bx:bn;if(Math.abs(ext-z.M)>1e-3)note(k,'逆問題2の答えが合わない '+JSON.stringify(z))}
   else{ /* 条件の不等式が、実際の範囲と一致するか */
     const ex=z.cor.replace(/−/g,'-').replace(/≦/g,'<=').replace(/≧/g,'>=').replace(/\\b(p|L|R)\\b/g,'v');
     const dbl=ex.match(/^(\\S+) (<=|<|>=|>) v (<=|<|>=|>) (\\S+)$/);
     const pred=eval(dbl?'(v)=>('+dbl[1]+dbl[2]+'v)&&(v'+dbl[3]+dbl[4]+')':'(v)=>'+ex);
     for(let v=-6.37;v<=11;v+=.25){let p=z.p,L=z.L,R=z.R;if(z.n===1)p=v;else if(z.n===2){L=v;R=v+z.w}else{R=v;if(R<=L)continue}
       const f=x=>z.a*(x-p)**2+z.q,inr=p>=L&&p<=R,vals=[f(L),f(R)];if(inr)vals.push(f(p));
       const ext=z.E==='最大'?Math.max(...vals):Math.min(...vals);
       const actual=z.vt?(inr&&near(f(p),ext)):(near(f(R),ext)&&!near(f(L),ext)&&!(inr&&near(f(p),ext)));
       if(!!pred(v)!==actual){note(k,'条件が実際と違う v='+v+' '+z.cor+' '+JSON.stringify(z));break}}}
 }}
 return {checks,per,bad}})(${N})`,ctx);
console.log('チェック回数:',report.checks,' 問題の生成数:',JSON.stringify(report.per));
if(report.bad.length){console.log('NG',report.bad.length,'件（先頭）');report.bad.forEach(b=>console.log(' -',b));process.exit(1)}
console.log('OK: 食い違い 0 件');
