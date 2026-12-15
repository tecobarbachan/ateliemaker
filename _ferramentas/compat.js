// Gera CSS de compatibilidade para aparelhos antigos (iOS 12+, Android 5+).
// Uso: node compat.js entrada.css saida.css
// Não altera o CSS original: o arquivo gerado é carregado DEPOIS dele e só age em navegadores antigos.
const fs=require('fs'),postcss=require('postcss'),autoprefixer=require('autoprefixer');
const [,,inp,out]=process.argv;
const css=fs.readFileSync(inp,'utf8');
const root=postcss.parse(css);
const blocks={narrow:[],ratio:[],math:[],logical:[],clip:[],focus:[],gap:[],prefix:[]};

function splitArgs(s){const a=[];let d=0,cur='';for(const ch of s){if(ch==='('){d++;cur+=ch}else if(ch===')'){d--;cur+=ch}else if(ch===','&&d===0){a.push(cur.trim());cur=''}else cur+=ch}a.push(cur.trim());return a}
function mathFallback(v){ // clamp(a,b,c)->a ; max(a,..)->a ; min(a,..)->a
  for(;;){const m=/\b(clamp|max|min)\(/.exec(v);if(!m)return v;let i=m.index+m[0].length,d=1,j=i;for(;j<v.length&&d;j++){if(v[j]==='(')d++;else if(v[j]===')')d--}
    const inner=v.slice(i,j-1),args=splitArgs(inner);let rep=args[0];
    if(m[1]==='min'){const fx=args.find(a=>!/%|v[wh]|clamp|min|max/.test(a));if(fx)rep=fx}
    if(m[1]==='max'&&/env\(/.test(rep)&&args[1])rep=args[1].replace(/env\([^,]*,\s*([^)]*)\)/,'$1');
    v=v.slice(0,m.index)+rep+v.slice(j)}
}
const ctx=r=>{const p=r.parent;return p&&p.type==='atrule'?('@'+p.name+' '+p.params):''};
function push(kind,c,text){blocks[kind].push({c,text})}
const phys={'padding-block':['padding-top','padding-bottom'],'padding-inline':['padding-left','padding-right'],'margin-block':['margin-top','margin-bottom'],'margin-inline':['margin-left','margin-right']};

// mapa base de display/direção/quebra por seletor
const base={};
root.walkRules(r=>{if(ctx(r))return;r.each(d=>{if(d.type!=='decl')return;const b=base[r.selector]=base[r.selector]||{};if(['display','flex-direction','flex-wrap','gap','row-gap','column-gap'].includes(d.prop))b[d.prop]=d.value})});

root.walkRules(r=>{
  if(r.parent&&r.parent.type==='atrule'&&/keyframes/.test(r.parent.name))return;
  const c=ctx(r),sel=r.selector;let math=[],logi=[],clip=[];
  r.each(d=>{if(d.type!=='decl')return;
    if(/\b(clamp|min|max)\(/.test(d.value)&&!/^--/.test(d.prop))math.push(d.prop+':'+mathFallback(d.value)+(d.important?' !important':''));
    if(phys[d.prop]){const v=postcss.list.space(mathFallback(d.value));logi.push(phys[d.prop][0]+':'+v[0],phys[d.prop][1]+':'+(v[1]||v[0]))}
    if(d.prop==='inset'){const v=postcss.list.space(mathFallback(d.value));const t=v[0],rr=v[1]||t,b=v[2]||t,l=v[3]||rr;logi.push('top:'+t,'right:'+rr,'bottom:'+b,'left:'+l)}
    if(/^overflow(-x|-y)?$/.test(d.prop)&&d.value==='clip')clip.push(d.prop+':hidden');
  });
  if(math.length)push('math',c,sel+'{'+math.join(';')+'}');
  if(!c&&math.some(x=>/^grid-template-columns:.*minmax\(\d+px/.test(x)))push('narrow','@media (max-width:420px)',sel+'{grid-template-columns:1fr}');
  let ar=null,isGrid=false;r.each(d=>{if(d.type!=='decl')return;if(d.prop==='aspect-ratio')ar=d.value;if(d.prop==='display'&&d.value==='grid')isGrid=true});
  if(ar&&isGrid){const pr=ar.split('/').map(Number);const pct=pr.length===2?(pr[1]/pr[0]*100):(100/pr[0]);push('ratio',c,r.selectors.map(x=>x+'::before').join(',')+'{content:"";padding-top:'+(+pct.toFixed(3))+'%;grid-area:1/1}');push('ratio',c,r.selectors.map(x=>x+' > *').join(',')+'{grid-area:1/1}')}
  if(logi.length)push('logical',c,sel+'{'+logi.join(';')+'}');
  if(clip.length){push('clip',c,sel+'{'+clip.join(';')+'}');
    // o Safari antigo do iPhone ignora overflow só no body: repete no html
    if(sel==='body'&&clip.some(x=>/^overflow(-x)?:/.test(x)))push('clip',c,'html{overflow-x:hidden}body{position:relative}');}
  // :focus-visible numa lista de seletores derruba a regra inteira em navegadores antigos
  const parts=r.selectors;if(parts.some(s=>s.includes(':focus-visible'))&&parts.some(s=>!s.includes(':focus-visible'))){
    const keep=parts.filter(s=>!s.includes(':focus-visible'));push('focus',c,keep.join(',')+'{'+r.nodes.filter(n=>n.type==='decl').map(d=>d.prop+':'+d.value+(d.important?' !important':'')).join(';')+'}')}
  // gap em flex: espaçamento por margens quando o navegador não suporta
  let g=null,disp=null,dir=null,wrap=null;
  r.each(d=>{if(d.type!=='decl')return;if(d.prop==='gap')g=d.value;if(d.prop==='row-gap')g=(g?postcss.list.space(g)[0]:'0')+' '+d.value;if(d.prop==='display')disp=d.value;if(d.prop==='flex-direction')dir=d.value;if(d.prop==='flex-wrap')wrap=d.value});
  if(!g)return;
  const b=base[sel]||base[r.selectors[0]]||{};const bdisp=disp||b.display,bdir=dir||b['flex-direction']||'row',bwrap=wrap||b['flex-wrap']||'nowrap';
  const gv=postcss.list.space(mathFallback(g)),rg=gv[0],cg=gv[1]||gv[0];
  const pref=s=>'.no-flexgap '+s.trim();
  const kids=a=>r.selectors.map(s=>pref(s)+a).join(',');
  const rules=[];
  const reset=c&&b.gap?'margin-top:0;margin-left:0;':'';
  if(!/flex/.test(bdisp||'')){ if(reset)rules.push(kids(' > * + *')+'{'+reset+'}'); }
  else if(bwrap==='wrap'||bwrap==='wrap-reverse'){rules.push(kids(' > *')+'{'+reset+'margin-right:'+cg+';margin-bottom:'+rg+'}');}
  else if(/column/.test(bdir))rules.push(kids(' > * + *')+'{'+reset+'margin-top:'+rg+'}');
  else rules.push(kids(' > * + *')+'{'+reset+'margin-left:'+cg+'}');
  rules.forEach(t=>push('gap',c,t));
});
// prefixos -webkit- que o Safari antigo exige
const pre=postcss([autoprefixer({overrideBrowserslist:['iOS >= 12','Safari >= 12','Android >= 5','Chrome >= 49'],grid:false,flexbox:'no-2009'})]).process(css,{from:undefined}).root;
pre.walkDecls(d=>{if(/^-webkit-/.test(d.prop)&&!css.includes(d.prop+':')){const r=d.parent;if(r.type==='rule'&&!(r.parent&&r.parent.type==='atrule'&&/keyframes/.test(r.parent.name)))push('prefix',ctx(r),r.selector+'{'+d.prop+':'+d.value+'}')}});

function emit(list,wrap){if(!list.length)return'';const by={};list.forEach(x=>{(by[x.c]=by[x.c]||[]).push(x.text)});
  let s='';for(const c in by){const body=by[c].join('\n');s+=c?c+'{\n'+body+'\n}\n':body+'\n'}return wrap?wrap+'{\n'+s+'}\n':s}
let o='/* Gerado por _ferramentas/compat.js — compatibilidade com iPhone/iPad (iOS 12+) e Android 5+.\n   Só tem efeito em navegadores antigos; não edite à mão. */\n';
o+='/* tamanhos fluidos (clamp/min/max) */\n'+emit(blocks.math,'@supports not (width:clamp(1px,1px,1px))');
o+=emit(blocks.narrow,'@supports not (width:clamp(1px,1px,1px))');
o+='/* aspect-ratio */\n'+emit(blocks.ratio,'@supports not (aspect-ratio:1)');
o+='/* propriedades lógicas */\n'+emit(blocks.logical,'@supports not (padding-block:1px)');
o+='/* overflow: clip */\n'+emit(blocks.clip,'@supports not (overflow:clip)');
o+='/* :focus-visible em listas de seletores */\n'+emit(blocks.focus,'@supports not (height:1dvh)');
o+='/* gap em flexbox (classe no-flexgap posta pelo app.js) */\n'+emit(blocks.gap,'');
o+='/* prefixos */\n'+emit(blocks.prefix,'');
fs.writeFileSync(out,o);
console.log(out,Object.fromEntries(Object.entries(blocks).map(([k,v])=>[k,v.length])));
