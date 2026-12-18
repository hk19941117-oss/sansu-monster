// 幼年期：頭が大きく、体は小さく丸い。目は低く、左右に離す。
export const C={
 hidamo:{ink:"#8f2f2c",m:["#ff8566","#ee6450","#ffab8d"],w:["#ffc24d","#f29a2e"],l:["#fff0cf","#ffdca6"],h:["#fff3d6","#f2d3a0"],e:"#4a1c1c",i:"#c9523a",k:"#ff5f62"},
 shizumo:{ink:"#2b6a9e",m:["#8ed8fa","#62bcec","#c2ecff"],w:["#6fe0d4","#3fc0bd"],l:["#ffffff","#dcf2fb"],h:["#4db5f2","#2f94da"],e:"#16355c",i:"#2f86c9",k:"#ff8fae"},
 mebumo:{ink:"#7a6a35",m:["#fff0bd","#f2d98f","#fffbe6"],w:["#8ed663","#62b649"],l:["#ffffff","#fbeec6"],h:["#ff9fbd","#f37a9f"],e:"#43331a",i:"#8a6a2a",k:"#ff9f8c"},
};
const PASTEL={hidamo:{m:["#ffa58c","#f98a74","#ffc9b5"]},shizumo:{m:["#a9e2fb","#84cdf3","#d6f4ff"]},mebumo:{m:["#fff3cc","#f6e0a2","#fffdf0"]}};
export const O={
 flame:"M0 0C-36 -2 -50 -28 -36 -56C-30 -48 -22 -46 -16 -50C-20 -76 -6 -94 14 -106C14 -84 30 -74 36 -54C42 -34 30 -2 0 0Z",
 flameIn:"M1 -5C-17 -8 -19 -28 -4 -46C4 -34 20 -30 16 -15C13 -7 8 -5 1 -5Z",
 horn:"M-18 8C-22 -16 -18 -38 -4 -48C6 -54 16 -48 18 -36C21 -20 22 -6 18 10Z",
 wing:"M0 12C-12 -24 -40 -48 -72 -50C-84 -50 -88 -40 -83 -31C-78 -23 -77 -16 -79 -8C-81 2 -74 8 -65 7C-61 18 -50 26 -38 22C-24 34 -8 30 0 12Z",
 tip:"M-19 14C-32 -4 -15 -22 0 -38C15 -22 32 -4 19 14C11 23 -11 23 -19 14Z",
 fin:"M4 -24C-16 -50 -50 -60 -72 -50C-84 -44 -82 -32 -73 -26C-90 -24 -97 -10 -90 0C-85 7 -77 7 -71 6C-79 15 -78 29 -66 32C-42 38 -14 32 4 20Z",
 tailfin:"M0 0C24 4 38 -10 46 -32C53 -48 74 -50 82 -36C86 -28 84 -20 78 -15C92 -12 98 2 90 13C78 30 40 34 2 26Z",
 drop:"M0 -28C4 -13 19 -5 19 10C19 22 11 29 0 29C-11 29 -19 22 -19 10C-19 -5 -4 -13 0 -28Z",
 ear:"M6 4C-2 -38 -44 -70 -90 -66C-101 -64 -104 -54 -99 -45C-80 -10 -42 14 6 4Z",
 sprout:"M0 0C-2 -26 -24 -44 -50 -42C-58 -40 -59 -33 -56 -27C-47 -8 -24 4 0 0Z",
};
const VIEW="2 -26 402 402", EGG_VIEW="36 60 328 328";
let uid=0;
export function cute(sp,st){
  const c={...C[sp],...(st===3?PASTEL[sp]:{})}; const k="c"+uid++; let defs="",out="",n=0;
  const sw=st===3?0:7;
  const part=(d,q,t="",o={})=>{const id=k+n++;defs+=`<clipPath id="${id}"><path d="${d}"/></clipPath>`;const s=o.flip?1:-1;const dx=o.s??7;
    out+=`<g transform="${t}"><path d="${d}" fill="${q[1]}"/><g clip-path="url(#${id})"><path d="${d}" fill="${q[0]}" transform="translate(${s*dx} ${-dx*1.25})"/></g>${sw?`<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${sw/(o.k??1)}" stroke-linejoin="round"/>`:""}</g>`;};
  const line=(d,col,w,t="")=>{out+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" transform="${t}"/>`;};
  const ell=(x,y,rx,ry)=>`M${x-rx} ${y}A${rx} ${ry} 0 1 1 ${x+rx} ${y}A${rx} ${ry} 0 1 1 ${x-rx} ${y}Z`;
  const both=(d,q,x,y,r,s,o={})=>{part(d,q,`translate(${x} ${y}) rotate(${r}) scale(${s})`,{k:s,...o});part(d,q,`translate(${400-x} ${y}) rotate(${-r}) scale(${-s} ${s})`,{k:s,...o,flip:1});};
  const tube=(d,w)=>{if(sw)line(d,c.ink,w+sw);line(d,c.m[1],w);};
  const blob=st===1;
  // うしろ：しっぽ・羽・ひれ
  const tx=blob?308:250, ty=blob?322:344, hy=blob?150:120, side=blob?86:78;
  if(sp==="hidamo"){ both(O.wing,c.w,blob?96:146,blob?230:292,blob?10:12,blob?.95:.82);
    const a=`M${tx-20} ${ty}C${tx+16} ${ty+12} ${tx+44} ${ty+6} ${tx+56} ${ty-12}`;tube(a,18);part(O.tip,c.h,`translate(${tx+66} ${ty-30}) rotate(30) scale(.85)`); }
  if(sp==="shizumo") part(O.tailfin,c.w,`translate(${tx-12} ${ty-4}) scale(${blob?.95:1.05})`);
  if(sp==="mebumo"){ const a=`M${tx-20} ${ty}C${tx+12} ${ty+10} ${tx+34} ${ty+2} ${tx+44} ${ty-16}`;tube(a,15);
    part(O.drop,c.h,`translate(${tx+50} ${ty-40}) rotate(12) scale(1.12)`);part("M-26 2C-18 0 -14 4 -10 10C-8 2 -4 -2 0 -6C4 -2 8 2 10 10C14 4 18 0 26 2C26 22 14 32 0 32C-14 32 -26 22 -26 2Z",c.w,`translate(${tx+48} ${ty-28}) rotate(12)`,{s:4}); }
  if(sp==="hidamo") both(O.horn,c.h,blob?138:118,blob?128:92,blob?-20:-26,blob?.9:1.05);
  if(sp==="shizumo") both(O.fin,c.w,blob?92:80,blob?214:176,0,blob?.82:.92);
  if(sp==="mebumo") both(O.ear,c.w,blob?146:128,blob?134:98,blob?-4:-8,blob?.95:1.12);
  let ex,ey,er;
  if(blob){
    both(ell(0,0,27,15),c.m,156,346,0,1,{s:4});
    const b="M200 108C282 108 326 178 326 250C326 320 276 346 200 346C124 346 74 320 74 250C74 178 118 108 200 108Z";
    part(b,c.m,"",{s:12}); const id=k+"b";defs+=`<clipPath id="${id}"><path d="${b}"/></clipPath>`;
    out+=`<g clip-path="url(#${id})"><ellipse cx="200" cy="334" rx="84" ry="58" fill="${c.l[0]}"/></g>`;
    if(sw) out+=`<path d="${b}" fill="none" stroke="${c.ink}" stroke-width="${sw}"/>`;
    both(ell(0,0,21,13),c.m,102,288,-38,1,{s:4}); ex=52;ey=226;
  }else{
    both(ell(0,0,25,15),c.m,166,356,0,1,{s:4});
    const b="M200 236C156 236 136 284 138 320C140 348 164 358 200 358C236 358 260 348 262 320C264 284 244 236 200 236Z";part(b,c.m,"",{s:8});
    out+=`<ellipse cx="200" cy="318" rx="38" ry="34" fill="${c.l[0]}"/>`;
    both(ell(0,0,23,13),c.m,144,290,-52,1,{s:4});
    const h="M200 62C290 62 338 116 338 178C338 240 284 266 200 266C116 266 62 240 62 178C62 116 110 62 200 62Z";part(h,c.m,"",{s:13});
    ex=64;ey=184;
  }
  const top=blob?112:68;
  if(sp==="hidamo"){part(O.flame,["#ffb938","#ff9326"],`translate(200 ${top+20}) scale(${blob?.78:.92})`,{s:6});out+=`<path d="${O.flameIn}" fill="#ffec8f" transform="translate(200 ${top+20}) scale(${blob?.78:.92})"/>`;}
  if(sp==="shizumo"){tube(`M200 ${top+2}C198 ${top-12} 203 ${top-22} 212 ${top-28}`,9);part(O.drop,c.h,`translate(222 ${top-44}) rotate(28) scale(.95)`,{s:5});out+=`<ellipse cx="215" cy="${top-42}" rx="4" ry="7" fill="#fff" opacity=".9" transform="rotate(28 215 ${top-42})"/>`;}
  if(sp==="mebumo"){both(O.sprout,c.w,201,top+8,6,blob?.8:.95,{s:5});}
  // 顔
  const L=200-ex,R=200+ex;
  const ck=(x)=>`<ellipse cx="${x}" cy="${ey+(blob?27:33)}" rx="${blob?17:20}" ry="${blob?10:12}" fill="${c.k}" opacity=".5"/>`;
  out+=ck(L-(blob?24:30))+ck(R+(blob?24:30));
  const eye=x=>{
    if(st===1) return `<ellipse cx="${x}" cy="${ey}" rx="11" ry="14.5" fill="${c.e}"/><circle cx="${x-3.5}" cy="${ey-5.5}" r="4.4" fill="#fff"/>`;
    if(st===2){const g=k+"g"+x;defs+=`<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${c.e}"/><stop offset="1" stop-color="${c.i}"/></linearGradient>`;
      return `<ellipse cx="${x}" cy="${ey}" rx="23" ry="29" fill="url(#${g})"/><ellipse cx="${x-7}" cy="${ey-11}" rx="9" ry="10.5" fill="#fff"/><circle cx="${x+9}" cy="${ey+11}" r="5" fill="#fff" opacity=".92"/><circle cx="${x-9}" cy="${ey+13}" r="2.6" fill="#fff" opacity=".7"/>`;}
    return `<ellipse cx="${x}" cy="${ey}" rx="15" ry="19" fill="${c.e}"/><circle cx="${x-5}" cy="${ey-7}" r="6" fill="#fff"/><circle cx="${x+5}" cy="${ey+7}" r="2.8" fill="#fff" opacity=".85"/>`;};
  out+=eye(L)+eye(R);
  const my=ey+(blob?12:20), mc=c.e;
  if(sp==="mebumo") out+=`<ellipse cx="200" cy="${my-7}" rx="7" ry="4.8" fill="${mc}"/>`;
  if(st===3) out+=`<path d="M184 ${my}Q200 ${my+5} 216 ${my}C216 ${my+18} 208 ${my+25} 200 ${my+25}C192 ${my+25} 184 ${my+18} 184 ${my}Z" fill="#8f2f3c"/><ellipse cx="200" cy="${my+20}" rx="9" ry="5.5" fill="#ff8f95"/>`;
  else line(`M187 ${my}Q193.500 ${my+9} 200 ${my+1}Q206.500 ${my+9} 213 ${my}`,mc,5);
  if(sp==="hidamo"&&st!==3) out+=`<path d="M206 ${my+5}L210 ${my+13}L214 ${my+3}Z" fill="#fff" stroke="${mc}" stroke-width="2" stroke-linejoin="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs>${defs}</defs>${out}</svg>`;
}

export function egg(sp){
  const c=C[sp], d="M200 92C264 92 316 184 316 252C316 320 266 360 200 360C134 360 84 320 84 252C84 184 136 92 200 92Z";
  const shell={hidamo:["#fff1d9","#ffd9ae"],shizumo:["#effaff","#c3e6f7"],mebumo:["#fffbe3","#eee2ae"]}[sp];
  const spot=(x,y,s,r=0)=>{const t=`translate(${x} ${y}) rotate(${r}) scale(${s})`;
    if(sp==="hidamo") return `<path d="${O.flame}" fill="${c.m[0]}" transform="${t} translate(0 50)"/>`;
    if(sp==="shizumo") return `<path d="${O.drop}" fill="${c.h[0]}" transform="${t} scale(1.5)"/>`;
    return `<g transform="${t} translate(0 18)" fill="${c.w[0]}"><path d="${O.sprout}"/><path d="${O.sprout}" transform="scale(-1 1)"/></g>`;};
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${EGG_VIEW}"><defs><clipPath id="e"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${shell[1]}"/><g clip-path="url(#e)"><path d="${d}" fill="${shell[0]}" transform="translate(-14 -18)"/>${spot(200,238,.82)}${spot(112,290,.6,-12)}${spot(288,290,.6,12)}${spot(146,160,.5,-8)}${spot(252,166,.44,10)}${spot(200,348,.55)}<path d="M132 190C138 168 150 146 166 130" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/></g><path d="${d}" fill="none" stroke="${c.ink}" stroke-width="7"/></svg>`;
}
