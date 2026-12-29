(()=>{'use strict';
const C=window.RONA_CONFIG;if(!C)throw Error('config.js belum tersedia');const $=id=>document.getElementById(id),q=(s,r=document)=>Array.from(r.querySelectorAll(s));
const cat=id=>C.categories.find(x=>x.id===id)||C.categories[0],tBy=id=>C.catalog.find(x=>x.id===id)||C.catalog[0];
const firstDesign=C.catalog.find(d=>d.couture)||C.catalog[0];const state={template:firstDesign,data:C.defaults(C.categories[0]),colors:[...firstDesign.colors],font:firstDesign.font,bodyFont:firstDesign.bodyFont,titleFont:firstDesign.titleFont||firstDesign.bodyFont,fontSizes:{title:100,name:100,body:100,detail:100},size:'a5',photo:null,zoom:100,px:50,py:50,decor:true,artOpacity:100,category:'all',style:'all',collection:'all',search:'',sort:'newest',page:1,busy:false,drafts:new Map(),layers:{}};
const pageSize=12;
let toastTimer,renderPending=false,renderVersion=0;
function announce(t){const n=$('toast');n.textContent=t;n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),4200)}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),rgba=(hex,a)=>{const n=parseInt(hex.replace('#',''),16);return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,a].join(',')+')'};
function seeded(seed){let x=seed>>>0;return ()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
function round(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function line(c,coords,color,width=2){c.beginPath();coords.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function ellipse(c,x,y,rx,ry,angle,fill,stroke=null,lw=1.5){c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),angle,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function diamond(c,x,y,r,fill,stroke){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.68,y);c.lineTo(x,y+r);c.lineTo(x-r*.68,y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function star(c,x,y,r,color,n=4){c.beginPath();for(let i=0;i<n*2;i++){let a=i*Math.PI/n-Math.PI/2,rr=i%2?r*.27:r;i?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fillStyle=color;c.fill()}
function arch(c,x,y,w,h){c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w*.48);c.bezierCurveTo(x,y+w*.17,x+w*.23,y,x+w*.5,y);c.bezierCurveTo(x+w*.77,y,x+w,y+w*.17,x+w,y+w*.48);c.lineTo(x+w,y+h);c.closePath()}
function outline(c,x,y,w,h,kind,r=20){if(kind==='arch')arch(c,x,y,w,h);else if(kind==='circle'||kind==='oval'){c.beginPath();c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)}else round(c,x,y,w,h,kind==='square'?5:r)}
function petal(c,x,y,len,w,a,fill,stroke){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w*.9,-len*.3,-w*.72,-len*.78,0,-len);c.bezierCurveTo(w*.72,-len*.78,w*.9,-len*.3,0,0);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=1.3;c.strokeStyle=stroke;c.stroke()}c.restore()}
function flower(c,x,y,r,ink,accent,type=0){let n=type===1?9:type===2?6:5;for(let i=0;i<n;i++){let a=i*Math.PI*2/n;petal(c,x,y,r,r*.55,a,rgba(accent,.24+i%2*.14),rgba(ink,.48))}ellipse(c,x,y,r*.17,r*.17,0,accent,rgba(ink,.65),1.2);for(let i=0;i<6;i++){let a=i*Math.PI/3;ellipse(c,x+Math.cos(a)*r*.12,y+Math.sin(a)*r*.12,r*.035,r*.035,0,ink)}}
function branch(c,x,y,len,angle,ink,accent,variant=0){c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.19,-len*.52,0,-len);c.strokeStyle=rgba(ink,.6);c.lineWidth=2.4;c.stroke();for(let i=1;i<7;i++){const yy=-len*i/7,xx=Math.sin(i/7*Math.PI)*len*.095;const v=(i%2?1:-1);petal(c,xx,yy,len*.22,len*.085,v*(.85+(i%3)*.18),rgba(accent,.19+(i%3)*.09),rgba(ink,.54));if(variant%2===0)petal(c,xx,yy,len*.15,len*.075,-v*.85,rgba(accent,.16),rgba(ink,.4))}c.restore()}
function ribbon(c,x,y,w,h,col){c.beginPath();c.moveTo(x-w/2,y);c.bezierCurveTo(x-w*.22,y-h,x+w*.15,y+h,x+w/2,y);c.lineWidth=h*.24;c.strokeStyle=col;c.stroke()}
function fitText(c,text,maxWidth,initial,weight,family,min=16){let s=initial;font(c,s,weight,family);while(c.measureText(text).width>maxWidth&&s>min){s-=1.5;font(c,s,weight,family)}return s}
function textLine(c,txt,x,y,maxWidth,size,weight,family,color,align='center'){if(!txt)return;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';fitText(c,String(txt),maxWidth,size,weight,family);c.fillText(String(txt),x,y,maxWidth)}
function wrapLines(c,str,maxWidth){let arr=[],line0='';for(const word of String(str||'').replace(/\n/g,' \n ').split(/\s+/).filter(Boolean)){if(word==='\n'){if(line0)arr.push(line0);line0='';continue}const p=line0?line0+' '+word:word;if(c.measureText(p).width>maxWidth&&line0){arr.push(line0);line0=word}else line0=p}if(line0)arr.push(line0);return arr}
function paragraph(c,txt,x,y,w,h,start,min,family,color,weight='400',align='center'){if(!txt)return;let fs=start,ls;do{font(c,fs,weight,family);ls=wrapLines(c,txt,w);if(ls.length*fs*1.28<=h||fs<=min)break;fs-=1.5}while(true);let lh=Math.min(fs*1.28,h/Math.max(1,ls.length));c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';let top=y+(h-ls.length*lh)/2+lh/2;ls.forEach((l,i)=>c.fillText(l,x,top+i*lh,w))}
function dateText(d){if(!d)return 'Tanggal acara';const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d);if(!m)return d;return new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(+m[1],+m[2]-1,+m[3])))}
// RonaInvite Atelier 2.0 — original vector stationery, intentionally different page compositions.
const FONT_ROWS=C.fonts, FONT_MAP=new Map(FONT_ROWS.map(f=>[f.id,f])), fontObjects=new Map(), loadingFonts=new Map();
function requestFace(id){if(!FONT_MAP.has(id))return Promise.resolve();if(loadingFonts.has(id))return loadingFonts.get(id);const f=FONT_MAP.get(id);const ff=new FontFace(f.id,'url(data:font/woff2;base64,'+f.data+')',{weight:'400',style:'normal'});document.fonts.add(ff);fontObjects.set(id,ff);const promise=ff.load();loadingFonts.set(id,promise);return promise}
function fontsFor(d,opt={}){return [...new Set([opt.font||d.font,opt.bodyFont||d.bodyFont,opt.titleFont||d.titleFont||d.bodyFont])]}
function font(c,size,weight,family){const actual=FONT_MAP.has(family);c.font=(actual?'400':weight)+' '+Math.max(8,size).toFixed(1)+'px "'+family+'", Georgia, serif'}
function drawPath(c,draw,fill,stroke,width=2){c.beginPath();draw(c);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function box(c,x,y,w,h,fill,r=0,stroke=null){round(c,x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function scallop(c,x,y,w,h,col,stroke){c.save();c.strokeStyle=stroke||col;c.fillStyle=col;c.beginPath();const r=22;for(let i=0;i<=w;i+=r*2)c.arc(x+i,y,r,Math.PI,0);c.lineTo(x+w+r,y+h);for(let i=w;i>=0;i-=r*2)c.arc(x+i,y+h,r,0,Math.PI);c.closePath();c.fill();if(stroke)c.stroke();c.restore()}
function leafArt(c,x,y,l,a,ink,ac,type=0){c.save();c.translate(x,y);c.rotate(a);drawPath(c,p=>{p.moveTo(0,0);p.bezierCurveTo(-l*.45,-l*.25,-l*.42,-l*.77,0,-l);p.bezierCurveTo(l*.36,-l*.69,l*.40,-l*.28,0,0)},rgba(ac,.68),rgba(ink,.62),1.5);line(c,[[0,0],[0,-l*.92]],rgba(ink,.45),1.3);if(type)for(let i=1;i<5;i++){let yy=-l*i/6;line(c,[[0,yy],[-l*.20,yy-l*.14]],rgba(ink,.35),1);line(c,[[0,yy],[l*.2,yy-l*.14]],rgba(ink,.35),1)}c.restore()}
function bloom(c,x,y,r,ink,ac,petals=8,style=0){c.save();c.translate(x,y);for(let i=0;i<petals;i++){const a=i*2*Math.PI/petals; c.save();c.rotate(a);let g=c.createLinearGradient(0,-r,0,0);g.addColorStop(0,rgba(ac,.85));g.addColorStop(1,rgba(ac,.12));drawPath(c,p=>{p.moveTo(0,0);p.bezierCurveTo(-r*.55,-r*.22,-r*.47,-r*.95,0,-r);p.bezierCurveTo(r*.48,-r*.95,r*.58,-r*.23,0,0)},style===1?rgba('#fffdf4',.92):g,rgba(ink,.25),1);c.restore()}ellipse(c,0,0,r*.20,r*.20,0,rgba(ink,.85));ellipse(c,0,0,r*.10,r*.10,0,ac);c.restore()}
function vine(c,x,y,l,a,ink,ac,kind='leaf'){c.save();c.translate(x,y);c.rotate(a);drawPath(c,p=>{p.moveTo(0,0);p.bezierCurveTo(l*.28,-l*.32,-l*.20,-l*.70,l*.10,-l)},null,rgba(ink,.64),2.2);for(let i=1;i<8;i++){let yy=-l*i/8,xx=Math.sin(i*.8)*l*.055;leafArt(c,xx,yy,l*(.19-i*.006),(i%2?1:-1)*1.00,ink,ac,kind==='tropical');if(kind==='lavender'||kind==='cherry'||kind==='meadow'){bloom(c,xx+(i%2?20:-20),yy-l*.055,l*.07,ink,ac,kind==='lavender'?4:5,kind==='meadow'?1:0)}}c.restore()}
function fan(c,x,y,r,ink,ac){c.save();c.translate(x,y);for(let i=0;i<17;i++){let a=Math.PI+i*Math.PI/16;line(c,[[0,0],[Math.cos(a)*r,Math.sin(a)*r]],rgba(ac,.8),2)}for(let i=1;i<5;i++){c.beginPath();c.arc(0,0,r*i/5,Math.PI,2*Math.PI);c.strokeStyle=rgba(ac,.56);c.lineWidth=2;c.stroke()}c.restore()}
function ornament(c,d,H,colors){const [bg,p,ink,ac]=colors,R=seeded(d.seed),m=d.motif;const left=45,right=955;const edge=(i)=>i%2?right:left;const dark=['night','ink','jewel'].includes(d.finish);
 const foliage=['leaf','rose','olive','meadow','cherry','tea','lavender','sprig','tropical','peony','daisy','artnouveau','paperpetals','lotus'];
 if(foliage.includes(m)){
   const kind=m==='leaf'?'leaf':m, floral=['rose','meadow','cherry','peony','daisy','paperpetals','lotus','artnouveau'].includes(m);
   if(m==='rose'||m==='peony'||m==='paperpetals'){for(const [x,y,a] of [[60,70,1.4],[945,H-65,-1.6]]){vine(c,x,y,H*.27,a,ink,ac,kind);for(let j=0;j<5;j++){let r=33+R()*49;bloom(c,x+(j%2?1:-1)*(12+R()*45),y+(y>H/2?-1:1)*j*53,r,ink,j%2?p:ac,m==='peony'?12:8,m==='paperpetals'?1:0)}}}
   else if(m==='lotus'){for(let j=0;j<7;j++)bloom(c,j*165-6,H-12,78-j%2*15,ink,ac,7);for(let i=0;i<2;i++)vine(c,i?980:20,H*.45,300,i?-1.2:1.2,ink,ac,kind)}
   else if(m==='daisy'||m==='meadow'||m==='lavender'){for(let j=0;j<12;j++){let x=20+j*88,y=H-10;vine(c,x,y,65+R()*120,(R()-.5)*.7,ink,ac,kind);bloom(c,x+12,y-60-R()*50,18+R()*20,ink,m==='daisy'?'#d8a43a':ac,m==='lavender'?5:10,m==='daisy'?1:0)}}
   else if(m==='tropical'){for(let i=0;i<7;i++){leafArt(c,edge(i),H*(.08+.135*i),160+R()*100,i%2?-1.5:1.5,ink,ac,1)}}
   else if(m==='artnouveau'){for(const x of [45,955]){drawPath(c,v=>{v.moveTo(x,0);v.bezierCurveTo(x+(x<500?220:-220),H*.2,x+(x<500?-120:120),H*.73,x,H)},null,ac,5);for(let i=0;i<4;i++)bloom(c,x,H*(.22+.18*i),40,ink,ac,6)}}
   else {vine(c,-4,H*.48,H*.42,0.08,ink,ac,kind);vine(c,1004,H*.91,H*.42,-0.08,ink,ac,kind);if(floral)for(let j=0;j<5;j++)bloom(c,edge(j),H*(.12+.18*j),32+R()*20,ink,ac,5)}
   return;
 }
 if(m==='minaret'||m==='henna'||m==='moroccan'||m==='porcelain'||m==='lanterns'){
   if(m==='minaret'){for(const x of [38,962]){box(c,x-17,H*.07,34,H*.30,rgba(ac,.35),7);ellipse(c,x,H*.07,27,20,0,ac);star(c,x,H*.035,12,ac,5)}for(let x=60;x<1000;x+=110)diamond(c,x,H-33,21,rgba(ac,.22),ac)}
   else if(m==='henna'){for(let i=0;i<12;i++){let x=edge(i),y=H*(.06+.077*i);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;ellipse(c,x+Math.cos(a)*25,y+Math.sin(a)*25,12,21,a,rgba(ac,.15),ac,2)}ellipse(c,x,y,12,12,0,ac)}}
   else if(m==='lanterns'){for(let i=0;i<5;i++){const x=[35,210,500,780,965][i],y=18+(i%2)*44;line(c,[[x,0],[x,y+30]],ac,2);box(c,x-23,y+30,46,81,rgba(ac,.33),12,ac);for(let j=-1;j<=1;j++)line(c,[[x+j*10,y+40],[x+j*10,y+100]],ac,1);diamond(c,x,y+20,18,ac,null)}}
   else{for(let i=0;i<12;i++)for(const x of [30,970]){let y=30+i*(H-60)/11;diamond(c,x,y,25,rgba(ac,.18),ac);star(c,x,y,14,ac,8)}if(m==='porcelain')for(let i=0;i<8;i++)bloom(c,65+i*125,H-35,29,ink,ac,5,1)}
   return;
 }
 if(m==='fan'||m==='lace'||m==='crest'){if(m==='fan'){fan(c,500,H*.10,120,ink,ac);fan(c,50,H,170,ink,ac);fan(c,950,H,170,ink,ac)}else if(m==='lace'){for(let i=0;i<Math.ceil(H/45);i++)for(const x of [27,973]){ellipse(c,x,i*45,25,23,0,null,ac,1.4);bloom(c,x,i*45,15,ink,ac,6,1)}}else{for(const x of [32,968])for(let i=1;i<=6;i++)diamond(c,x,H*i/7,18,rgba(ac,.18),ac);fan(c,500,H-25,105,ink,ac)}return}
 if(['stars','sparkle','orbit','monogram'].includes(m)){for(let i=0;i<38;i++){let x=i<18?R()*120:880+R()*120,y=R()*H;star(c,x,y,4+R()*18,rgba(ac,.4+R()*.5),i%3?4:5)}if(m==='orbit'){for(let j=0;j<4;j++)ellipse(c,500,H*.10,180+j*26,39+j*12,-.25,null,rgba(ac,.4),2)}if(m==='stars'){ellipse(c,90,90,55,55,0,ac);ellipse(c,109,71,51,51,0,bg)}if(m==='monogram'){for(let j=0;j<3;j++)ellipse(c,500,H*.095,85+j*13,65+j*10,0,null,rgba(ac,.66),1.5)}return}
 if(['sun','desert','mountain','forest','safari','city','waves','shells','clouds','tile'].includes(m)){
   if(m==='sun'||m==='desert'||m==='mountain'||m==='city'){let y=H*.19;ellipse(c,825,70,62,62,0,rgba(ac,.55));for(let layer=0;layer<3;layer++){drawPath(c,v=>{v.moveTo(0,y);for(let j=0;j<=12;j++)v.lineTo(j*84,y-25-Math.abs(Math.sin(j*(1.38+layer*.2)+layer))*((m==='mountain'?100:50)-layer*10));v.lineTo(1000,y+20);v.lineTo(0,y+20);v.closePath()},rgba(ac,.14+layer*.13),null);y+=31}if(m==='city')for(let j=0;j<10;j++)box(c,j*100,H*.17-R()*90,70,70+R()*40,rgba(ac,.35))}
   else if(m==='clouds'){for(let i=0;i<8;i++){let x=i*145-30;ellipse(c,x,H*.105+Math.sin(i)*26,120,53,0,rgba('#fffdf6',.65));star(c,x+20,H*.045,12,ac,5)}}
   else if(m==='forest'||m==='safari'){for(let j=0;j<10;j++){let x=j*112,y=H-10,h=80+R()*130;line(c,[[x,y],[x,y-h]],ink,5);if(m==='forest'){for(let i=0;i<3;i++)drawPath(c,v=>{v.moveTo(x,y-h+i*24);v.lineTo(x-48+i*8,y-h+60+i*24);v.lineTo(x+48-i*8,y-h+60+i*24);v.closePath()},rgba(ac,.4+i*.12),null)}else{for(let i=0;i<5;i++)leafArt(c,x,y-h,55,(i-2)*.63,ink,ac,1)}}if(m==='safari'){// a tiny giraffe silhouette, entirely decorative
      const x=85,y=H-82;ellipse(c,x,y,35,19,0,ac);box(c,x+15,y-63,15,63,ac,7);ellipse(c,x+25,y-63,22,12,0,ac);for(let j=0;j<4;j++)box(c,x-22+j*14,y+8,6,46,ac,2);for(let j=0;j<4;j++)ellipse(c,x-20+j*12,y-3,4,5,0,ink)}}
   else if(m==='waves'||m==='shells'){for(let i=0;i<6;i++){ribbon(c,500,H-20-i*17,1050,30,rgba(ac,.12+i*.08))}if(m==='shells'){fan(c,62,H-40,70,ink,ac);fan(c,938,H-40,70,ink,ac)}}
   else {for(let i=0;i<10;i++)for(let j=0;j<2;j++){let x=i*105+20,y=j*55+20;diamond(c,x,y,26,rgba(ac,.20),ac);bloom(c,x,y,15,ink,ac,6,1)}}
   return;
 }
 if(['balloons','confetti','butterfly','citrus','bow','ribbontrail','champagne','coffee','tape','checkers','ticket','abstract','blocks','line'].includes(m)){
   if(m==='balloons'){for(let i=0;i<6;i++){let x=edge(i)+(i%2?-1:1)*R()*45,y=55+i*H*.13,r=35+R()*18;ellipse(c,x,y,r,r*1.2,0,rgba(i%3?ac:p,.85),ink,1);drawPath(c,v=>{v.moveTo(x,y+r);v.bezierCurveTo(x-24,y+r+38,x+20,y+r+68,x-12,y+r+98)},null,ac,2)}}
   else if(m==='confetti'){for(let i=0;i<72;i++){let x=i<36?R()*95:905+R()*95,y=R()*H;c.save();c.translate(x,y);c.rotate(R()*6.28);box(c,-5,-9,10,18,rgba(i%3?ac:ink,.6),2);c.restore()}}
   else if(m==='butterfly'){for(let i=0;i<6;i++){let x=edge(i),y=H*(.12+i*.14);c.save();c.translate(x,y);c.rotate(i%2?-.4:.4);for(const a of [-1,1]){ellipse(c,a*20,-13,26,35,a*.7,rgba(ac,.6),ink,1.4);ellipse(c,a*18,19,18,26,-a*.3,rgba(p,.8),ink,1.4)}line(c,[[0,-22],[0,36]],ink,3);c.restore()}}
   else if(m==='citrus'){for(let i=0;i<6;i++){let x=edge(i),y=65+i*H*.16;ellipse(c,x,y,44,44,0,ac,ink,2);ellipse(c,x,y,36,36,0,rgba(p,.9));for(let j=0;j<8;j++){let a=j*Math.PI/4;line(c,[[x,y],[x+Math.cos(a)*36,y+Math.sin(a)*36]],ink,1)}leafArt(c,x,y-32,55,.75,ink,'#77a65c',1)}}
   else if(m==='bow'||m==='ribbontrail'){const x=m==='bow'?500:80,y=m==='bow'?58:H*.2;for(const sign of [-1,1])drawPath(c,v=>{v.moveTo(x,y);v.bezierCurveTo(x+sign*130,y-95,x+sign*155,y+65,x,y+13);v.closePath()},rgba(ac,.68),ac,2);ellipse(c,x,y,17,14,0,ac);for(let i=0;i<3;i++)ribbon(c,500,H-25-i*19,1000,38,rgba(ac,.25+i*.12))}
   else if(m==='champagne'){for(const x of [70,930]){drawPath(c,v=>{v.moveTo(x-24,H*.78);v.quadraticCurveTo(x-25,H*.85,x,H*.86);v.quadraticCurveTo(x+25,H*.85,x+24,H*.78);v.closePath()},rgba(ac,.45),ac,2);line(c,[[x,H*.86],[x,H*.92]],ac,3);line(c,[[x-25,H*.92],[x+25,H*.92]],ac,3)}}
   else if(m==='coffee'){for(const x of [55,945]){ellipse(c,x,H*.82,36,36,0,rgba(ac,.30),ac,2);ellipse(c,x,H*.82,24,24,0,ac);ellipse(c,x+35,H*.82,13,17,0,null,ac,3);for(let i=0;i<3;i++)ellipse(c,x-24+i*25,H*.93,10,18,.6,ink,ac,1)}}
   else if(m==='tape'){for(const [x,y] of [[120,55],[850,H-55]]){c.save();c.translate(x,y);c.rotate(-.2);box(c,-70,-18,140,36,rgba(ac,.5),2);c.restore()}}
   else if(m==='checkers'||m==='ticket'){for(let i=0;i<14;i++){let y=i*H/14;for(const x of [0,960])box(c,x,y,40,H/14,i%2?rgba(ac,.55):rgba(p,.7));}if(m==='ticket')for(let x=50;x<1000;x+=50)ellipse(c,x,H-20,6,6,0,ac)}
   else if(m==='abstract'||m==='blocks'){for(let i=0;i<5;i++){const x=edge(i),y=H*(.10+i*.19);if(m==='blocks')box(c,x-48,y-40,100,80,rgba(ac,.5),0);else ellipse(c,x,y,90,150,R()*2,rgba(ac,.32),null)}}
   else for(const x of [60,940])line(c,[[x,100],[x,H-100]],rgba(ac,.55),2);
 }
}
// 25 compositions, with dedicated photo and content zones; decorative area separate from readable text.
const comp={
 leaf:[125,.075,255,.235,'oval', 'sideR', 1],rose:[350,.075,300,.210,'oval','center',0],letter:[680,.78,198,.145,'rectangle','left',2],deco:[385,.084,230,.19,'arch','center',3],minimal:[690,.775,195,.14,'circle','left',0],mihrab:[380,.08,240,.19,'arch','center',4],postcard:[110,.06,325,.25,'rectangle','sideR',5],coast:[255,.055,490,.25,'rectangle','center',6],ribbon:[375,.39,250,.14,'oval','ribbon',7],celestial:[385,.075,230,.19,'circle','center',8],portrait:[665,.065,235,.24,'oval','sideL',9],tile:[375,.39,250,.14,'rectangle','ribbon',10],sunset:[285,.055,430,.245,'rectangle','center',11],cloud:[350,.07,300,.225,'circle','center',12],daisy:[110,.075,280,.22,'circle','sideR',13],gala:[690,.775,195,.14,'oval','left',14],lace:[370,.065,260,.23,'oval','center',15],side:[680,.065,215,.24,'rectangle','sideL',16],safari:[315,.055,370,.25,'arch','center',17],arch:[370,.075,260,.21,'arch','center',18],party:[665,.055,235,.25,'rectangle','sideL',19],scallop:[350,.07,300,.22,'oval','center',20],ticket:[110,.06,290,.25,'rectangle','sideR',21],editorial:[650,.055,265,.25,'rectangle','sideL',22],polaroid:[115,.065,310,.24,'rectangle','sideR',23]};
function composition(d,H){const a=comp[d.layout]||comp.minimal;return {x:a[0],y:a[1]*H,w:a[2],h:a[3]*H,shape:a[4],mode:a[5],style:a[6]}}
function drawPaper(c,d,H,cols){const [bg,p,ink,ac]=cols,z=composition(d,H),f=d.finish;const g=c.createLinearGradient(0,0,1000,H);g.addColorStop(0,bg);g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,0,1000,H);
 if(f==='gingham')for(let x=0;x<1000;x+=52){box(c,x,0,26,H,rgba(ac,.10));}if(f==='gingham')for(let y=0;y<H;y+=52)box(c,0,y,1000,26,rgba(ac,.10));
 if(f==='paper'||f==='cream'||f==='sand'){const random=seeded(d.seed);for(let i=0;i<500;i++)ellipse(c,random()*1000,random()*H,1+random()*1.6,1,0,rgba(ac,.10))}
 const m=d.layout;
 if(m==='mihrab'||m==='arch'){arch(c,95,45,810,H-90);c.fillStyle=rgba(bg,.72);c.fill();c.strokeStyle=rgba(ac,.86);c.lineWidth=5;c.stroke();arch(c,113,65,774,H-130);c.strokeStyle=rgba(ac,.36);c.lineWidth=2;c.stroke()}
 else if(m==='deco'){for(let i=0;i<4;i++){let k=36+14*i;line(c,[[k,0],[k,H-k],[1000-k,H-k],[1000-k,0]],rgba(ac,.9-i*.14),i===0?5:2);}}
 else if(m==='rose'||m==='lace'||m==='scallop'){if(m==='scallop'){scallop(c,90,38,820,H-76,rgba(bg,.89),rgba(ac,.48))}else{box(c,82,36,836,H-72,rgba(bg,.68),m==='rose'?78:10,rgba(ac,.45));}}
 else if(['side','leaf','editorial','postcard','ticket','polaroid','portrait','party','daisy'].includes(m)){const isRight=z.mode==='sideL';box(c,isRight?620:0,0,isRight?380:430,H*.315,rgba(ac,.26),0);if(m==='ticket'){line(c,[[90,H*.32],[910,H*.32]],ac,2);for(let k=0;k<17;k++)ellipse(c,100+k*50,H*.32,5,5,0,bg)}if(m==='editorial'){box(c,0,0,12,H,ac);box(c,988,0,12,H,ac)}if(m==='polaroid')box(c,z.x-18,z.y-17,z.w+36,z.h+48,'#fffaf1',4);}
 else if(m==='ribbon'||m==='tile'){box(c,0,H*.365,1000,H*.195,rgba(ac,.18));line(c,[[0,H*.365],[1000,H*.365]],ac,3);line(c,[[0,H*.56],[1000,H*.56]],ac,3)}
 else if(m==='gala'){box(c,45,30,910,H-60,null,2,ac);line(c,[[80,H*.30],[920,H*.30]],ac,3);box(c,0,H*.735,1000,H*.265,rgba(ac,.13))}
 else if(m==='letter'){line(c,[[90,65],[910,65]],ac,3);line(c,[[90,H-65],[910,H-65]],ac,3)}
 else if(m==='coast'||m==='sunset'||m==='cloud'||m==='safari'){box(c,0,0,1000,H*.30,rgba(ac,.15));}
 else if(m==='minimal'){box(c,80,50,840,H-100,null,1,rgba(ac,.46))}
 else if(m==='celestial'){ellipse(c,500,H*.16,240,H*.13,0,rgba(ac,.12),rgba(ac,.45),2)}
 if(d.variant===1)line(c,[[95,H*.96],[905,H*.96]],rgba(ac,.5),2);
}
function centerArt(c,d,z,cols){const [bg,p,ink,ac]=cols, m=d.motif, R=seeded(d.seed), cx=z.x+z.w/2,cy=z.y+z.h/2,k=Math.min(z.w/280,z.h/210);c.save();c.translate(cx,cy);c.scale(k,k);
 const f=(x,y,r,n=8,col=ac,sty=0)=>bloom(c,x,y,r,ink,col,n,sty);
 const l=(x,y,len,a,col=ac)=>leafArt(c,x,y,len,a,ink,col,1);
 const dot=(x,y,r,col=ac)=>ellipse(c,x,y,r,r,0,col);
 const plant=(kind)=>{for(let j=0;j<5;j++){const x=(j-2)*26,y=65;vine(c,x,y,100+R()*45,(j-2)*.15,ink,ac,kind)}};
 if(m==='leaf'||m==='olive'||m==='sprig'||m==='tea'||m==='lavender'||m==='tropical'){plant(m);if(m==='tropical')for(let i=0;i<5;i++)l(0,65,115,(i-2)*.56,i%2?ac:p)}
 else if(['rose','peony','cherry','daisy','meadow','paperpetals','artnouveau','lotus'].includes(m)){const n=m==='daisy'?11:m==='cherry'?5:m==='peony'?15:m==='lotus'?7:8;for(let j=0;j<5;j++){const a=(j-2)*.5,x=(j-2)*37,y=-20+Math.abs(j-2)*13;l(x*.5,65,90,a,ac);f(x,y,j===2?57:32,n,j%2?p:ac,m==='daisy'||m==='paperpetals'?1:0)}if(m==='lotus'){for(let i=0;i<3;i++)ribbon(c,0,68+i*8,230,18,rgba(ac,.58))}}
 else if(m==='minaret'||m==='moroccan'||m==='henna'||m==='lanterns'||m==='porcelain'){if(m==='minaret'){box(c,-65,-4,130,78,rgba(ac,.48),3,ac);ellipse(c,0,-12,61,42,0,ac);for(const x of [-91,91]){box(c,x-8,-45,16,119,rgba(ac,.72),3);ellipse(c,x,-45,13,12,0,ac);star(c,x,-64,8,ac,5)}arch(c,-19,20,38,54);c.fillStyle=bg;c.fill();ellipse(c,0,-73,24,24,0,ac);ellipse(c,9,-80,21,21,0,bg)}
 else if(m==='lanterns'){for(let j=0;j<3;j++){let x=(j-1)*70,y=j===1?-5:20;line(c,[[x,-88],[x,y-52]],ac,2);diamond(c,x,y-47,21,ac,null);box(c,x-24,y-31,48,74,rgba(ac,.30),9,ac);for(let q=-1;q<=1;q++)line(c,[[x+q*9,y-20],[x+q*9,y+30]],ac,2);diamond(c,x,y+48,12,ac,null)}}
 else{for(let j=0;j<3;j++){let q=25+j*20;for(let i=0;i<8;i++){let a=i*Math.PI/4;ellipse(c,Math.cos(a)*q,Math.sin(a)*q,18,9,a,rgba(ac,.10+j*.12),ac,1.5)}}star(c,0,0,28,ac,8);}}
 else if(m==='fan'||m==='crest'||m==='lace'){if(m==='fan'){fan(c,0,45,103,ink,ac);diamond(c,0,51,12,ac,null)}else if(m==='crest'){drawPath(c,v=>{v.moveTo(-53,-50);v.lineTo(53,-50);v.lineTo(48,17);v.quadraticCurveTo(40,58,0,76);v.quadraticCurveTo(-40,58,-48,17);v.closePath()},rgba(ac,.19),ac,4);star(c,0,5,34,ac,5);for(let i=0;i<3;i++)diamond(c,(i-1)*23,-70,10,ac,null)}else{for(let i=0;i<16;i++){let a=i*Math.PI/8;ellipse(c,Math.cos(a)*55,Math.sin(a)*55,16,27,a,rgba(ac,.15),ac,1.6)}f(0,0,38,8,ac,1)}}
 else if(m==='stars'||m==='sparkle'||m==='orbit'){if(m==='stars'){dot(0,0,66,ac);dot(27,-19,63,bg);for(let j=0;j<7;j++)star(c,-95+R()*190,-75+R()*150,7+R()*13,ac,5)}else if(m==='orbit'){dot(0,0,49,rgba(ac,.7));for(let j=0;j<3;j++)ellipse(c,0,0,90+j*9,28+j*12,-.35+j*.2,null,ac,2);for(let j=0;j<4;j++)star(c,-90+R()*180,-70+R()*140,8,ac)}else{for(let j=0;j<9;j++)star(c,(j%3-1)*55,(Math.floor(j/3)-1)*52,18+j%3*10,ac)}}
 else if(m==='sun'||m==='desert'||m==='mountain'||m==='city'||m==='waves'||m==='shells'||m==='tile'){dot(58,-45,35,rgba(ac,.74));for(let j=0;j<3;j++)drawPath(c,v=>{v.moveTo(-126,55);for(let i=0;i<=8;i++)v.lineTo(-126+i*31,20+j*15-Math.abs(Math.sin(i*1.4+j))*(m==='mountain'?76-j*18:37-j*8));v.lineTo(126,83);v.lineTo(-126,83);v.closePath()},rgba(ac,.22+j*.20),null);if(m==='city'){for(let j=0;j<8;j++){let h=45+R()*85;box(c,-112+j*30,70-h,23,h,rgba(ink,.70),1);for(let k=0;k<3;k++)box(c,-105+j*30,65-h+k*13,7,6,ac)}}if(m==='shells'){fan(c,-47,66,49,ink,ac);fan(c,40,58,61,ink,ac)}if(m==='tile')for(let i=0;i<8;i++)diamond(c,-100+i*29,55,12,ac,bg)}
 else if(m==='forest'||m==='safari'){for(let j=0;j<5;j++){let x=(j-2)*46,h=95+R()*35;line(c,[[x,73],[x,73-h]],ink,3);for(let i=0;i<3;i++)drawPath(c,v=>{v.moveTo(x,73-h+i*23);v.lineTo(x-40+i*6,73-h+53+i*23);v.lineTo(x+40-i*6,73-h+53+i*23);v.closePath()},rgba(ac,.28+i*.19),null)}if(m==='safari'){ellipse(c,-35,38,35,17,0,ink);box(c,-15,-20,16,60,ink,6);ellipse(c,-4,-20,22,12,0,ink);for(let j=0;j<4;j++)box(c,-59+j*14,45,6,30,ink,2);for(let j=0;j<4;j++)dot(-54+j*13,36,4,p)}}
 else if(m==='clouds'||m==='balloons'||m==='confetti'){if(m==='clouds'){for(let j=0;j<5;j++){ellipse(c,(j-2)*38,15+(j%2)*8,36,26,0,rgba('#fffdf6',.9),rgba(ac,.35),1.5)}for(let j=0;j<6;j++)star(c,-95+R()*190,-70+R()*50,8+R()*6,ac,5)}else if(m==='balloons'){for(let j=0;j<5;j++){let x=(j-2)*35,y=-35+Math.abs(j-2)*14;ellipse(c,x,y,25,36,0,j%2?rgba(ac,.55):ac,ac,1.5);drawPath(c,v=>{v.moveTo(x,y+36);v.quadraticCurveTo(x,40,0,80)},null,ink,1.5)}}else{for(let j=0;j<30;j++){c.save();c.rotate(j*.44);box(c,25+R()*62,-4,10+R()*9,6,j%2?p:ac,2);c.restore()}star(c,0,0,33,ac,5)}}
 else if(m==='butterfly'){for(const sign of [-1,1]){ellipse(c,sign*45,-26,46,60,sign*.70,rgba(ac,.72),ink,1.5);ellipse(c,sign*30,35,31,41,-sign*.35,rgba(p,.95),ink,1.5);for(let j=0;j<3;j++)dot(sign*(25+j*14),-20+j*4,6,rgba(bg,.85))}ellipse(c,0,0,5,50,0,ink)}
 else if(m==='citrus'){for(const [x,y,r] of [[-48,16,45],[35,-11,51]]){dot(x,y,r,ac);dot(x,y,r-7,p);for(let j=0;j<9;j++){let a=j*2*Math.PI/9;line(c,[[x,y],[x+Math.cos(a)*(r-9),y+Math.sin(a)*(r-9)]],ac,1.5)}l(x,y-r+4,44,.55,'#67956d')}}
 else if(m==='bow'||m==='ribbontrail'){for(const sign of [-1,1])drawPath(c,v=>{v.moveTo(0,0);v.bezierCurveTo(sign*115,-90,sign*128,53,0,8);v.closePath()},rgba(ac,.63),ac,2);for(const sign of [-1,1])drawPath(c,v=>{v.moveTo(sign*7,5);v.quadraticCurveTo(sign*38,42,sign*63,75);v.lineTo(sign*30,66);v.lineTo(sign*20,88);v.quadraticCurveTo(sign*5,50,0,9);v.closePath()},rgba(ac,.70),ac,1.5);dot(0,0,13,ac)}
 else if(m==='champagne'||m==='coffee'){if(m==='champagne'){for(const x of [-40,40]){c.save();c.translate(x,0);c.rotate(x<0?.25:-.25);drawPath(c,v=>{v.moveTo(-27,-58);v.lineTo(27,-58);v.quadraticCurveTo(23,15,0,15);v.quadraticCurveTo(-23,15,-27,-58)},rgba(ac,.51),ac,2);line(c,[[0,15],[0,64]],ac,3);line(c,[[-25,64],[25,64]],ac,3);c.restore()}for(let j=0;j<6;j++)star(c,-70+R()*140,-85+R()*30,6,ac)}else{ellipse(c,0,38,91,30,0,rgba(ac,.26),ac,2);box(c,-55,-35,110,68,rgba(ac,.58),20,ac);ellipse(c,0,-35,55,16,0,ink);ellipse(c,62,-8,25,24,0,null,ac,7);for(let j=-1;j<=1;j++)drawPath(c,v=>{v.moveTo(j*20,-58);v.bezierCurveTo(j*20-20,-75,j*20+12,-80,j*20,-98)},null,ac,2)}}
 else if(m==='abstract'||m==='blocks'||m==='checkers'||m==='ticket'||m==='tape'){if(m==='abstract'){for(let j=0;j<5;j++)ellipse(c,(j-2)*29,Math.sin(j)*20,43,58,j*.4,rgba(j%2?p:ac,.65))}else if(m==='blocks'||m==='checkers'){for(let j=0;j<15;j++)box(c,-100+j%5*40,-60+Math.floor(j/5)*40,38,38,j%2?ac:p,m==='blocks'?7:0)}else{box(c,-90,-65,180,130,rgba(ac,.17),3,ac);if(m==='tape'){box(c,-75,-50,150,85,rgba(ac,.38));star(c,0,-8,29,ac)}else{line(c,[[-65,-25],[65,-25]],ac,2);for(let j=0;j<9;j++)dot(-64+j*16,44,3,ac);star(c,0,5,22,ac)}}}
 else if(m==='line'||m==='monogram'){if(m==='monogram'){ellipse(c,0,0,66,66,0,null,ac,2);ellipse(c,0,0,55,55,0,null,ac,1.3);star(c,0,0,31,ac,4)}else line(c,[[-65,0],[65,0]],ac,2)}
 c.restore();
}
function drawPhoto(c,d,H,colors,opt,z,data){const [bg,p,ink,ac]=colors;const x=z.x,y=z.y,w=z.w,h=z.h;
 if(opt.photo){outline(c,x,y,w,h,z.shape,12);c.save();c.clip();const im=opt.photo,iw=im.width,ih=im.height,k=Math.max(w/iw,h/ih)*(opt.zoom||100)/100,dw=iw*k,dh=ih*k;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,x+(w-dw)*(opt.px??50)/100,y+(h-dh)*(opt.py??50)/100,dw,dh);c.restore();outline(c,x,y,w,h,z.shape,12);c.lineWidth=2.5;c.strokeStyle=ac;c.stroke();return;}
 // Printed stationery without a photo: a bespoke typographic medallion, not an empty photo placeholder.
 if(opt.decor===false)return;
 const cx=x+w/2,cy=y+h/2,r=Math.min(w,h)*.31;
 c.save();if(['rose','lace','portrait','mihrab','arch','deco','celestial'].includes(d.layout)){outline(c,x+15,y+12,w-30,h-24,z.shape,12);c.strokeStyle=rgba(ac,.65);c.lineWidth=2;c.stroke()}
 centerArt(c,d,z,colors);
 c.restore();
}
// EDITORIAL 3.0: full-bleed original stationery artwork with independently editable text layers.
const artworks=new Map(),artPromises=new Map();
function requestArtwork(d){if(d.occasion!=null){const idx=d.occasionArtId,asset=C.occasionArtwork?.[idx],key="occasion-"+idx;if(!asset)return Promise.resolve();if(artPromises.has(key))return artPromises.get(key);const im=new Image();im.src="data:image/webp;base64,"+asset.data;const ready=im.decode().then(()=>{artworks.set(key,im);return im});artPromises.set(key,ready);return ready}if(isAtelier(d)||d.graphic!=null)return Promise.resolve();const idx=d.artId??d.recipe;if(!C.artwork?.[idx])return Promise.resolve();if(artPromises.has(idx))return artPromises.get(idx);const im=new Image();im.src='data:image/webp;base64,'+C.artwork[idx].data;const ready=im.decode().then(()=>{artworks.set(idx,im);return im});artPromises.set(idx,ready);return ready}
function requestV6Scene(d){const asset=C.occasionScenes?.[d.occasionScene],key='scene-v6-'+d.occasionScene;if(!asset)return Promise.resolve();if(artPromises.has(key))return artPromises.get(key);const im=new Image();im.src='data:image/webp;base64,'+asset;const ready=im.decode().then(()=>{artworks.set(key,im);return im});artPromises.set(key,ready);return ready}
function requestDesign(d,opt={}){if(d.couture){const other={...d,coutureArt:d.coutureTheme*4+(d.coutureArt+1)%4};return Promise.all([...fontsFor(d,opt).map(requestFace),requestCouture(d),requestCouture(other)])}return Promise.all([...fontsFor(d,opt).map(requestFace),requestArtwork(d),requestV6Scene(d),...(d.occasionLayout===9?[requestV6Scene({...d,occasionScene:d.occasionScene===d.occasion?12+d.occasion:d.occasion})]:[])])}
function cover(c,im,x,y,w,h,focusX=.5,focusY=.5){const sw=im.naturalWidth||im.width,sh=im.naturalHeight||im.height,k=Math.max(w/sw,h/sh);c.drawImage(im,x+(w-sw*k)*focusX,y+(h-sh*k)*focusY,sw*k,sh*k)}
function graphicArt(c,d,H,cols,opt){const [bg,p,ink,ac]=cols,W=1000,g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,bg);g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,0,W,H);if(opt.decor===false)return true;const mode=d.graphic%12,n=d.graphic,chapter=Math.floor(d.recipe/12);c.save();if(chapter%2){c.translate(W,0);c.scale(-1,1)}const a=rgba(ac,.87),b=rgba(ink,.78),soft=rgba(ac,.19),P=(points,fill)=>drawPath(c,o=>{points.forEach(([x,y],i)=>i?o.lineTo(x,y):o.moveTo(x,y));o.closePath()},fill,null);
 if(mode===0){P([[0,0],[W*.52,0],[0,H*.28]],a);P([[W,H],[W*.50,H],[W,H*.74]],b);line(c,[[0,H*.27],[W*.51,0]],ac,3)}
 else if(mode===1){ellipse(c,0,H*.065,320,H*.16,0,a);ellipse(c,W,H*.97,340,H*.18,0,soft);ellipse(c,W,H*.97,175,H*.10,0,a)}
 else if(mode===2){box(c,0,0,W,H*.09,a);box(c,0,H*.936,W,H*.064,b);box(c,70,H*.115,140,9,ac);box(c,790,H*.905,140,9,ac)}
 else if(mode===3){for(let k=0;k<6;k++)for(let j=0;j<3;j++){if((k+j)%2){box(c,k*35,j*35,35,35,a);box(c,W-(k+1)*35,H-(j+1)*35,35,35,a)}}line(c,[[W*.08,H*.15],[W*.08,H*.85]],ac,2)}
 else if(mode===4){for(let j=0;j<3;j++){box(c,56+j*15,49+j*15,888-j*30,H-98-j*30,null,0,j%2?soft:ac)}box(c,430,0,140,65,ac,0);box(c,430,H-65,140,65,ac,0)}
 else if(mode===5){box(c,0,0,W*.10,H,a);box(c,W*.90,0,W*.10,H,soft);P([[0,H*.08],[W*.20,0],[W*.20,H*.08]],b);P([[W,H*.91],[W*.8,H],[W*.8,H*.91]],b)}
 else if(mode===6){for(let j=0;j<5;j++){let x=j*200;box(c,x,0,160,H*.07+(j%2)*40,j%2?soft:a,14);box(c,x,H*.94-(j%2)*25,160,H*.06+(j%2)*25,j%2?a:soft,14)}}
 else if(mode===7){for(let j=0;j<4;j++){let x=40+j*27;P([[x,0],[x+18,0],[0,H*.18+j*10],[0,H*.15+j*10]],rgba(ac,.35+j*.12));P([[W-x,H],[W-x-18,H],[W,H*.82-j*10],[W,H*.85-j*10]],rgba(ac,.35+j*.12))}}
 else if(mode===8){for(const [x,y,r] of [[-30,H*.13,170],[1030,H*.81,220],[60,H*.99,120]]){ellipse(c,x,y,r,r*1.18,.4,soft);ellipse(c,x,y,r*.68,r*.77,.4,a)}}
 else if(mode===9){for(let i=0;i<12;i++){let xx=i*90;box(c,xx,0,25,H*.085,i%2?a:b);box(c,xx,H*.935,25,H*.065,i%2?b:a)}}
 else if(mode===10){for(let i=0;i<6;i++){let x=30+i*43;diamond(c,x,55+Math.sin(i)*24,22,i%2?a:b,null);diamond(c,970-i*43,H-55-Math.sin(i)*24,22,i%2?b:a,null)}}
 else{for(let j=0;j<5;j++){ellipse(c,W*.50,-20,340+j*40,100+j*22,0,null,rgba(ac,.36+j*.09),3);ellipse(c,W*.5,H+20,340+j*40,100+j*22,0,null,rgba(ac,.36+j*.09),3)}}
 if(n>=12){const yy=H*(.925+chapter*.003);line(c,[[95+chapter*17,yy],[905-chapter*17,yy]],ac,2);for(let j=0;j<3+chapter%3;j++)diamond(c,W*.5+(j-(2+chapter%3)/2)*27,H*.95,7,ac,null)}c.restore();return true
}
// Atelier 4: edge-to-edge fine-art invitation compositions; no floating content cards.
const isAtelier=d=>d.layout==='editorial'||d.layout==='minimal';
function atelierMode(d){return d.recipe===11?0:d.recipe===31?1:d.recipe===4?2:d.recipe===28?3:d.recipe===42?4:d.recipe===38?5:6+(d.graphic??d.recipe)%12}
function atelierArt(c,d,H,cols,opt){
 const [bg,p,ink,ac]=cols,W=1000,mode=atelierMode(d),R=seeded(d.seed),g=c.createLinearGradient(0,0,W,H);
 g.addColorStop(0,bg);g.addColorStop(.55,p);g.addColorStop(1,bg);c.fillStyle=g;c.fillRect(0,0,W,H);
 if(opt.decor===false)return true;
 c.save();c.globalAlpha=(opt.artOpacity??100)/100;
 const fine=rgba(ac,.82),light=rgba(ac,.23),glow=rgba(ac,.08),metal=c.createLinearGradient(0,0,W,H);
 metal.addColorStop(0,rgba(ac,.47));metal.addColorStop(.35,ac);metal.addColorStop(.58,rgba(ac,.50));metal.addColorStop(.82,ac);metal.addColorStop(1,rgba(ac,.65));
 // Print-like subtle texture in negative space, rather than flat geometric blocks.
 for(let i=0;i<1450;i++){let x=R()*W,y=R()*H;ellipse(c,x,y,.65+R()*.9,.55,0,rgba(ac,.052))}
 const path=(fn,stroke=metal,width=1.8,fill=null)=>drawPath(c,fn,fill,stroke,width);
 const flourish=(x,y,sgn,yy)=>{c.save();c.translate(x,y);c.scale(sgn,yy);for(let i=0;i<4;i++){let k=i*13;path(q=>{q.moveTo(0,45+k);q.bezierCurveTo(65+k,-35,128+k,94,185+k,8);q.bezierCurveTo(205+k,-20,215+k,-16,225+k,10)},i%2?light:fine,1.4)}c.restore()};
 const corner=(x,y,sx,sy)=>{c.save();c.translate(x,y);c.scale(sx,sy);path(q=>{q.moveTo(0,165);q.lineTo(0,45);q.quadraticCurveTo(0,0,45,0);q.lineTo(165,0)},fine,2.6);path(q=>{q.moveTo(15,120);q.lineTo(15,52);q.quadraticCurveTo(15,15,52,15);q.lineTo(120,15)},light,1.5);diamond(c,21,21,9,ac,null);c.restore()};
 const curve=(side,base,amp)=>{c.save();if(side){c.translate(W,0);c.scale(-1,1)}for(let i=0;i<6;i++){let k=i*13;path(q=>{q.moveTo(-25,base-k);q.bezierCurveTo(140+k,base+amp*.3,10+k,base+amp*.78,190+k,base+amp);},i%2?light:fine,i===0?2.7:1.3)}c.restore()};
 const archLine=(x,y,w,h,n=3)=>{for(let i=0;i<n;i++){const k=i*13;path(q=>{q.moveTo(x+k,y+h);q.lineTo(x+k,y+w*.48);q.bezierCurveTo(x+k,y+w*.19,x+w*.18,y+k,x+w*.5,y+k);q.bezierCurveTo(x+w*.82,y+k,x+w-k,y+w*.19,x+w-k,y+w*.48);q.lineTo(x+w-k,y+h);},i===0?fine:light,i===0?2.6:1.2)}};
 const fanLines=(x,y,angle)=>{c.save();c.translate(x,y);c.rotate(angle);for(let j=0;j<17;j++){const a=Math.PI+j*Math.PI/16;path(q=>{q.moveTo(0,0);q.lineTo(Math.cos(a)*210,Math.sin(a)*210)},j%2?light:fine,1.1)}for(let j=1;j<=3;j++){c.beginPath();c.arc(0,0,65*j,Math.PI,2*Math.PI);c.strokeStyle=light;c.lineWidth=1.6;c.stroke()}c.restore()};
 // Each named family has a different composition, not just recoloring an identical ornament.
 if(mode===0){ // The Modern Edit: flowing engraved silk ribbons and an editorial border.
   path(q=>{q.moveTo(0,0);q.bezierCurveTo(400,0,70,H*.13,0,H*.24);q.closePath()},null,0,glow);
   path(q=>{q.moveTo(W,H);q.bezierCurveTo(600,H,940,H*.86,W,H*.72);q.closePath()},null,0,glow);
   curve(0,-H*.04,H*.44);curve(1,H*.66,H*.39);flourish(55,45,1,1);flourish(945,H-45,-1,-1);
   for(let j=0;j<3;j++)diamond(c,500+(j-1)*28,H*.06,j===1?10:5,ac,null);
 }else if(mode===1){ // City Lights: sculptural Art Deco skyline, never a rectangular date banner.
   for(const [x,dir] of [[42,1],[958,-1]]){for(let j=0;j<4;j++){let k=j*16;path(q=>{q.moveTo(x+dir*k,H*.92);q.lineTo(x+dir*k,H*.24+j*16);q.lineTo(x+dir*(k+32),H*.165+j*18);q.lineTo(x+dir*(k+32),H*.09+j*14);},j===0?fine:light,j===0?2.3:1.4)}}
   fanLines(500,H*.045,Math.PI);fanLines(500,H*.985,0);for(const [x,y] of [[67,H*.72],[933,H*.28]]){star(c,x,y,13,ac,4);ellipse(c,x,y,24,24,0,null,light,1.3)}
 }else if(mode===2){ // A Quiet Promise: engraved botanical tendrils, delicate flourishes.
   for(const [x,y,sx,sy] of [[22,22,1,1],[978,H-22,-1,-1]]){corner(x,y,sx,sy);c.save();c.translate(x,y);c.scale(sx,sy);vine(c,35,145,180,1.0,ink,ac,'leaf');for(let j=0;j<3;j++)bloom(c,52+j*40,23+Math.sin(j)*18,16+j*5,ink,ac,7,1);c.restore()}
   flourish(82,H*.095,1,1);flourish(918,H*.905,-1,-1);ellipse(c,500,H*.06,43,23,0,null,fine,1.6);diamond(c,500,H*.06,8,ac,null);
 }else if(mode===3){ // Nordic Note: botanical line art and breathing room.
   for(const [x,y,a] of [[35,H*.35,.02],[965,H*.83,-.12]]){vine(c,x,y,H*.29,a,ink,ac,'leaf');for(let j=0;j<3;j++)bloom(c,x+(x<500?22:-22),y-H*(.19-j*.06),18+j*4,ink,ac,5,1)}
   line(c,[[75,H*.06],[925,H*.06]],light,1);line(c,[[75,H*.94],[925,H*.94]],light,1);diamond(c,500,H*.06,9,ac,null);
 }else if(mode===4){ // Silk Monogram: round medallion and sweeping corner ribbons.
   ellipse(c,500,H*.067,64,34,0,null,fine,2);ellipse(c,500,H*.067,53,26,0,null,light,1.2);star(c,500,H*.067,13,ac,4);
   flourish(48,H*.08,1,1);flourish(952,H*.92,-1,-1);curve(0,H*.2,H*.48);curve(1,H*.42,H*.48);
 }else if(mode===5){ // Gallery Opening: sculptural waves and offset modern arcs.
   for(let j=0;j<6;j++){ellipse(c,-35,H*.15,115+j*21,H*.27+j*12,.25,null,j%2?light:fine,1.6);ellipse(c,1030,H*.84,130+j*17,H*.24+j*15,.25,null,j%2?fine:light,1.4)}
   for(let j=0;j<3;j++)diamond(c,120+j*17,H*.045,6+j*2,ac,null);
 }else{
   // Twelve separate ornament directions for the cross-category graphic variants.
   const v=mode-6;
   if(v===0||v===7){curve(0,H*.02,H*.43);curve(1,H*.55,H*.5);flourish(35,H*.06,1,1)}
   else if(v===1||v===8){for(let j=0;j<5;j++){ellipse(c,-20,H*.22,110+j*22,H*.23+j*20,.2,null,j%2?fine:light,1.4);ellipse(c,1020,H*.80,130+j*15,H*.20+j*15,.2,null,j%2?light:fine,1.4)}}
   else if(v===2||v===9){fanLines(48,H*.06,2.1);fanLines(952,H*.94,-.95);for(let j=0;j<3;j++){diamond(c,40,H*(.35+j*.15),8,ac,null);diamond(c,960,H*(.35+j*.15),8,ac,null)}}
   else if(v===3||v===10){for(const [x,y,sx,sy] of [[35,35,1,1],[965,35,-1,1],[35,H-35,1,-1],[965,H-35,-1,-1]])corner(x,y,sx,sy);for(let j=0;j<4;j++)star(c,500+(j-1.5)*28,H*.06,5+j%2*4,ac)}
   else if(v===4||v===11){archLine(62,32,876,H*.41,3);archLine(110,H*.68,780,H*.25,2);diamond(c,500,H*.945,9,ac,null)}
   else if(v===5){for(const [x,y,sx,sy] of [[45,55,1,1],[955,H-55,-1,-1]]){flourish(x,y,sx,sy);c.save();c.translate(x,y);c.scale(sx,sy);vine(c,20,160,145,1.3,ink,ac,'leaf');c.restore()}}
   else{for(let j=0;j<4;j++){ribbon(c,500,H*.045+j*12,950,42,rgba(ac,.13+j*.12));ribbon(c,500,H*.96-j*12,950,42,rgba(ac,.13+j*.12))}}
 }
 c.restore();return true;
}
function occasionEmblem(c,ci,v,x,y,scale,cols){
 const [bg,p,ink,ac]=cols;c.save();c.translate(x,y);c.scale(scale,scale);
 const fg=rgba(ac,.76),lt=rgba(ac,.17),detail=rgba(ink,.66),gold=rgba(ac,.9);
 const P=(fn,fill=null,stroke=gold,w=2)=>drawPath(c,fn,fill,stroke,w);
 const ribbonBow=(xx,yy)=>{for(const side of [-1,1])P(q=>{q.moveTo(xx,yy);q.bezierCurveTo(xx+side*22,yy-42,xx+side*65,yy-30,xx+side*63,yy-5);q.bezierCurveTo(xx+side*55,yy+24,xx+side*20,yy+8,xx,yy);q.closePath()},fg,detail,1.5);ellipse(c,xx,yy,10,8,0,gold);for(const side of [-1,1])P(q=>{q.moveTo(xx+side*3,yy+8);q.bezierCurveTo(xx+side*8,yy+30,xx+side*35,yy+36,xx+side*30,yy+55)},null,gold,5)};
 const crescent=(xx,yy,r)=>{P(q=>{q.moveTo(xx+r*.23,yy-r);q.arc(xx,yy,r,-Math.PI*.43,Math.PI*1.42);q.quadraticCurveTo(xx-r*.03,yy+r*.73,xx+r*.23,yy-r);q.closePath()},fg,detail,1.2);star(c,xx+r*.60,yy-r*.56,r*.19,ac,5)};
 const lantern=(xx,yy,k)=>{c.save();c.translate(xx,yy);c.scale(k,k);P(q=>{q.moveTo(-31,-45);q.lineTo(31,-45);q.lineTo(39,33);q.quadraticCurveTo(0,53,-39,33);q.closePath()},lt,gold,3);P(q=>{q.moveTo(-34,-45);q.quadraticCurveTo(0,-85,34,-45);q.closePath()},fg,detail,1.5);for(let z=-20;z<=20;z+=20)line(c,[[z,-40],[z,33]],gold,2);ellipse(c,0,0,9,20,0,rgba('#fff3bc',.9));line(c,[[0,-75],[0,-101]],gold,2);c.restore()};
 const sprig=(xx,yy,a)=>vine(c,xx,yy,102,a,ink,ac,'leaf');
 if(ci===0){if(v===1){ellipse(c,-32,-34,33,32,0,fg,detail,2);ellipse(c,32,-34,33,32,0,fg,detail,2);ellipse(c,0,14,65,56,0,rgba(p,.95),gold,2);ellipse(c,-20,8,4,5,0,ink);ellipse(c,20,8,4,5,0,ink);ellipse(c,0,27,16,10,0,fg);ribbonBow(0,65)}else if(v===2||v===0){crescent(0,0,55);for(let i=0;i<3;i++)star(c,-78+i*70,63,9+i*2,ac,5)}else if(v===3){for(let i=0;i<3;i++)bloom(c,(i-1)*38,Math.sin(i)*22,28,ink,ac,8,1);sprig(-22,64,.7);sprig(25,65,-.7)}else{ellipse(c,0,0,54,65,0,lt,gold,2);ribbonBow(0,-55);star(c,0,5,25,ac,5)}}
 else if(ci===1){if(v===1)ribbonBow(0,0);else if(v===2){for(let i=0;i<4;i++)ellipse(c,-65+i*43,5+Math.sin(i)*17,37,26,0,i%2?'#e6c2df':'#c0dcea');star(c,0,-41,16,ac,5)}else if(v===3){for(let i=0;i<5;i++)star(c,-65+i*33,Math.cos(i)*35,13+i%3*4,i%2?'#c490af':'#7298ba',5)}else{for(const [xx,cl] of [[-42,'#d995b5'],[42,'#89afce']]){ellipse(c,xx,-15,36,48,0,cl,gold,1.6);P(q=>{q.moveTo(xx,32);q.bezierCurveTo(xx-12,57,xx+15,73,xx,90)},null,detail,1.5)}ribbonBow(0,65)}}
 else if(ci===2){if(v===1){for(const x0 of [-40,40]){P(q=>{q.moveTo(x0-22,-65);q.lineTo(x0+22,-65);q.lineTo(x0+14,-6);q.quadraticCurveTo(x0,18,x0-14,-6);q.closePath()},lt,gold,2);line(c,[[x0,15],[x0,60]],gold,2);line(c,[[x0-25,60],[x0+25,60]],gold,2)}}else if(v===2)ribbonBow(0,0);else if(v===4){ellipse(c,0,0,49,49,0,null,gold,5);diamond(c,0,-51,20,fg,gold)}else{for(let i=0;i<7;i++){const a=i*6.28/7;bloom(c,Math.cos(a)*41,Math.sin(a)*41,26,ink,ac,9,1)}ellipse(c,0,0,16,16,0,null,gold,2)}}
 else if(ci===3){if(v===0){ellipse(c,-30,-7,30,30,0,null,gold,7);line(c,[[0,-7],[65,-7],[65,12]],gold,6);line(c,[[46,-7],[46,9]],gold,6);sprig(-4,59,.4)}else if(v===1||v===3){P(q=>{q.moveTo(-70,-12);q.lineTo(0,-72);q.lineTo(70,-12);q.lineTo(53,-12);q.lineTo(53,58);q.lineTo(-53,58);q.lineTo(-53,-12);q.closePath()},lt,gold,3);P(q=>{q.moveTo(-17,58);q.lineTo(-17,10);q.quadraticCurveTo(0,-8,17,10);q.lineTo(17,58)},fg,gold,2);sprig(-57,69,-.25);sprig(58,69,.25)}else{for(let i=0;i<9;i++){let a=i*6.28/9;leafArt(c,Math.cos(a)*62,Math.sin(a)*62,25,a+1.4,ink,ac,1)}bloom(c,0,0,36,ink,ac,8,1)}}
 else if(ci===4){if(v===0||v===2){ribbonBow(0,0);for(let j=0;j<4;j++)star(c,-75+j*50,-42+j%2*22,9,ac)}else if(v===3){for(let i=0;i<4;i++){ellipse(c,0,0,22+i*13,43+i*8,i*.2,null,gold,1.5)}star(c,0,0,23,ac)}else{for(let i=0;i<10;i++){const a=i*Math.PI/5;line(c,[[Math.cos(a)*28,Math.sin(a)*28],[Math.cos(a)*72,Math.sin(a)*72]],gold,3);star(c,Math.cos(a)*79,Math.sin(a)*79,6,ac,4)}star(c,0,0,22,ac)}}
 else if(ci>=5&&ci<=7){if(ci===6&&v===0)lantern(0,0,1);else if(ci===6&&v===2){lantern(-30,-14,.6);for(let i=0;i<3;i++)ellipse(c,22+i*24,45-i*8,13,29,.6,fg,gold,1.6)}else if(ci===7&&v===0){for(const xx of [-34,34]){diamond(c,xx,0,43,lt,gold);for(let y0=-26;y0<=26;y0+=13)line(c,[[xx-21,y0],[xx+21,y0]],gold,1.4);line(c,[[xx,43],[xx-15,65]],gold,2)}}else if(v===2||v===3){P(q=>{q.moveTo(-60,58);q.lineTo(-60,-8);q.bezierCurveTo(-60,-43,-15,-61,0,-76);q.bezierCurveTo(15,-61,60,-43,60,-8);q.lineTo(60,58)},lt,gold,2.7);crescent(0,-17,25);for(const xx of [-50,50])star(c,xx,42,8,ac,8)}else if(v===1){for(let i=0;i<8;i++){let a=i*Math.PI/4;diamond(c,Math.cos(a)*43,Math.sin(a)*43,19,lt,gold)}star(c,0,0,25,ac,8)}else{crescent(0,0,53);sprig(-57,68,.8);sprig(57,68,-.8)}}
 else if(ci===8){if(v===0||v===2){for(let j=0;j<4;j++)ellipse(c,0,0,30+j*12,62-j*9,j*.52,null,gold,2);star(c,0,0,17,ac)}else if(v===1){sprig(-36,65,-.68);sprig(36,65,.68);P(q=>{q.moveTo(-50,-30);q.quadraticCurveTo(-18,-45,0,-20);q.quadraticCurveTo(18,-45,50,-30);q.lineTo(50,40);q.quadraticCurveTo(20,26,0,49);q.quadraticCurveTo(-20,26,-50,40);q.closePath()},lt,gold,2);line(c,[[0,-20],[0,49]],gold,2)}else if(v===3){for(let i=0;i<5;i++)line(c,[[-68+i*34,55],[-48+i*34,-50+i%2*18]],gold,4)}else{for(let j=0;j<3;j++)diamond(c,(j-1)*43,0,29,lt,gold);star(c,0,0,17,ac)}}
 else {if(v===0){for(let j=0;j<3;j++)star(c,-47+j*47,Math.sin(j)*38,23-j*3,ac,5);sprig(0,76,.5)}else if(v===1||v===4){P(q=>{q.moveTo(-74,52);q.quadraticCurveTo(-34,-78,8,-16);q.quadraticCurveTo(43,26,75,-68)},null,gold,3);star(c,70,-65,12,ac,4);for(let j=0;j<3;j++)ellipse(c,-53+j*30,26-j*27,4,4,0,ac)}else if(v===2){for(let j=0;j<5;j++)bloom(c,Math.sin(j)*48,(j-2)*23,21,ink,ac,7,1)}else{P(q=>{q.moveTo(-58,-30);q.lineTo(58,-30);q.lineTo(58,39);q.lineTo(-58,39);q.closePath()},lt,gold,2);line(c,[[-58,-30],[0,10],[58,-30]],gold,2);star(c,0,9,16,ac)}}
 c.restore();
}
function occasionArt(c,d,H,cols,opt){
 const [bg,p,ink,ac]=cols,W=1000,I=d.occasionLayout,V=d.occasionMotif,R=seeded(d.seed);const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,bg);g.addColorStop(.52,p);g.addColorStop(1,bg);c.fillStyle=g;c.fillRect(0,0,W,H);if(opt.decor===false)return true;
 c.save();c.globalAlpha=(opt.artOpacity??100)/100;const soft=rgba(ac,.18),fine=rgba(ac,.78);
 const P=(fn,col=fine,width=2,fill=null)=>drawPath(c,fn,fill,col,width);
 const emblem=(x,y,sz=1)=>occasionEmblem(c,d.occasion,V,x,y,sz,cols);
 for(let j=0;j<700;j++){ellipse(c,R()*W,R()*H,1+R(),.7,0,rgba(ac,.052))}
 const vineEdge=(x,y,ang)=>vine(c,x,y,H*.29,ang,ink,ac,V%2?'leaf':'meadow');
 const ornamental=(x,y,sx,sy)=>{c.save();c.translate(x,y);c.scale(sx,sy);for(let j=0;j<3;j++)P(q=>{let k=j*10;q.moveTo(0,112+k);q.bezierCurveTo(0,20+k,35+k,0,120+k,0);},j?soft:fine,2);c.restore()};
 const petalWave=(y,sign)=>{c.save();c.translate(0,y);c.scale(1,sign);for(let j=0;j<3;j++)P(q=>{q.moveTo(0,j*20);q.bezierCurveTo(250,-j*8-80,W*.6,120,W,j*18);},j%2?soft:fine,2.4);c.restore()};
 if(I===0){for(let j=0;j<3;j++){const k=j*13;P(q=>{q.moveTo(52+k,H-52);q.lineTo(52+k,H*.30);q.bezierCurveTo(52+k,H*.09,275,H*.018+k,500,H*.018+k);q.bezierCurveTo(725,H*.018+k,948-k,H*.09,948-k,H*.30);q.lineTo(948-k,H-52)},j?soft:fine,j?1.5:2.8)}emblem(500,H*.085,.72);emblem(500,H*.947,.42)}
 else if(I===1){vineEdge(30,H*.43,.02);vineEdge(970,H*.94,-.07);for(let j=0;j<5;j++){bloom(c,40+j%2*23,H*(.11+j*.064),22+j%3*7,ink,ac,8,1);bloom(c,960-j%2*23,H*(.67+j*.055),22+j%3*6,ink,ac,8,1)}emblem(500,H*.068,.67)}
 else if(I===2){petalWave(H*.045,1);petalWave(H*.96,-1);emblem(97,H*.092,.68);emblem(905,H*.92,.72);for(let j=0;j<5;j++)star(c,85+j*23,H*.04+j*4,5+j%2*4,ac)}
 else if(I===3){for(let j=0;j<4;j++){ellipse(c,-30,H*.19,95+j*17,H*.2+j*10,.27,null,j%2?fine:soft,1.8);ellipse(c,1030,H*.81,105+j*15,H*.20+j*11,.27,null,j%2?soft:fine,1.8)}emblem(895,H*.088,.85);emblem(99,H*.92,.8)}
 else if(I===4){for(const [x,y,sx,sy] of [[34,34,1,1],[966,34,-1,1],[34,H-34,1,-1],[966,H-34,-1,-1]])ornamental(x,y,sx,sy);emblem(500,H*.072,.74);for(let j=0;j<3;j++)diamond(c,500+(j-1)*18,H*.953,j===1?9:5,ac,null)}
 else if(I===5){for(let j=0;j<5;j++){ellipse(c,500,H*.076,107+j*18,48+j*10,0,null,j%2?soft:fine,1.3);ellipse(c,500,H*.965,107+j*18,45+j*10,0,null,j%2?soft:fine,1.3)}emblem(500,H*.071,.72)}
 else if(I===6){for(let j=0;j<35;j++){let x=j%2?R()*110:890+R()*110,y=R()*H;star(c,x,y,3+R()*12,rgba(ac,.3+R()*.47),j%3?4:5)}emblem(500,H*.074,.8);emblem(500,H*.945,.55)}
 else if(I===7){for(const [x,y,a] of [[90,H*.09,1.3],[910,H*.92,-1.4]]){vine(c,x,y,180,a,ink,ac,'leaf');for(let j=0;j<3;j++)bloom(c,x+(x<500?j*35:-j*35),y+(y<H/2?1:-1)*j*13,18+j*3,ink,ac,7,1)}emblem(500,H*.071,.55);emblem(500,H*.94,.47)}
 else if(I===8){for(const side of [0,1]){const x=side?960:40,sgn=side?-1:1;for(let j=0;j<4;j++)P(q=>{let k=j*14;q.moveTo(x+sgn*k,H*.94);q.lineTo(x+sgn*k,H*.22+k);q.lineTo(x+sgn*(k+38),H*.16+k);q.lineTo(x+sgn*(k+38),H*.06+k)},j?soft:fine,1.8)}fan(c,500,H*.065,80,ink,ac);emblem(500,H*.073,.68)}
 else {petalWave(H*.048,1);for(let j=0;j<10;j++){let x=j%2?953:47,y=H*(.15+j*.08);leafArt(c,x,y,27,j%2?-1.3:1.3,ink,ac,1)}emblem(500,H*.07,.74);emblem(500,H*.945,.56)}
 c.restore();return true;
}
function pageArt(c,d,H,cols,opt){if(d.occasion!=null){
 const [bg,p,ink,ac]=cols,g=c.createLinearGradient(0,0,1000,H);g.addColorStop(0,bg);g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,0,1000,H);
 if(opt.decor===false)return true;
 const artwork=artworks.get('occasion-'+d.occasionArtId);if(!artwork)return occasionArt(c,d,H,cols,opt);
 const alpha=(opt.artOpacity??100)/100,changed=bg!==d.colors[0]||p!==d.colors[1];c.save();c.globalAlpha=alpha*(changed?.77:1);if(d.occasionFlip){c.translate(1000,0);c.scale(-1,1)}c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(artwork,0,0,1000,H);c.restore();
 if(changed){c.save();c.globalCompositeOperation='color';c.globalAlpha=.24*alpha;c.fillStyle=g;c.fillRect(0,0,1000,H);c.restore()}
 return true;
}if(isAtelier(d))return atelierArt(c,d,H,cols,opt);if(d.graphic!=null)return graphicArt(c,d,H,cols,opt);const [bg,p,ink,accent]=cols,W=1000;const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,bg);g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,0,W,H);if(opt.decor===false)return false;
 const a=artworks.get(d.artId??d.recipe);if(!a)return false;
 const changed=bg!==d.colors[0]||p!==d.colors[1],opacity=(opt.artOpacity??100)/100;c.save();c.globalAlpha=opacity*(changed?.72:1);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';// stretch modestly for non-A5 formats; edge ornaments remain visible
 if(d.mirror){c.translate(W,0);c.scale(-1,1)}c.drawImage(a,0,0,W,H);c.restore();
 if(changed){c.save();c.globalCompositeOperation='color';c.globalAlpha=.22*opacity;c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}
 return true;
}
const PROFILE=[
 {key:'heirloom',name:'Klasik · center',align:'center',start:.18,end:.92,margin:150,title:38,nameSize:108,date:'line',rule:'hairline'},
 {key:'script',name:'Script romantis',align:'center',start:.13,end:.91,margin:125,title:33,nameSize:138,date:'split',rule:'flourish'},
 {key:'letter',name:'Surat editorial',align:'left',start:.14,end:.94,margin:180,title:46,nameSize:105,date:'plain',rule:'left'},
 {key:'deco',name:'Art Deco gala',align:'center',start:.14,end:.92,margin:145,title:48,nameSize:111,date:'badge',rule:'diamond'},
 {key:'minimal',name:'Minimal editorial',align:'left',start:.16,end:.94,margin:165,title:38,nameSize:124,date:'plain',rule:'left'},
 {key:'mihrab',name:'Mihrab klasik',align:'center',start:.22,end:.92,margin:166,title:43,nameSize:112,date:'split',rule:'diamond'},
 {key:'postcard',name:'Postcard',align:'right',start:.14,end:.89,margin:150,title:43,nameSize:118,date:'line',rule:'right'},
 {key:'modern',name:'Poster modern',align:'left',start:.14,end:.91,margin:155,title:72,nameSize:98,date:'band',rule:'bold'},
 {key:'ribbon',name:'Ribbon atelier',align:'center',start:.19,end:.91,margin:125,title:36,nameSize:139,date:'plain',rule:'flourish'},
 {key:'celestial',name:'Celestial typography',align:'center',start:.155,end:.92,margin:150,title:48,nameSize:116,date:'badge',rule:'diamond'},
 {key:'cutout',name:'Playful collage',align:'center',start:.16,end:.88,margin:130,title:60,nameSize:128,date:'band',rule:'dots'},
 {key:'ticket',name:'Ticket editorial',align:'left',start:.13,end:.9,margin:138,title:68,nameSize:96,date:'ticket',rule:'bold'},
 {key:'photo',name:'Photo story',align:'center',start:.39,end:.95,margin:92,title:37,nameSize:113,date:'line',rule:'hairline'},
 {key:'type',name:'Typography-led',align:'center',start:.11,end:.94,margin:120,title:60,nameSize:150,date:'plain',rule:'hairline'},
 {key:'formal',name:'Formal executive',align:'left',start:.14,end:.93,margin:145,title:77,nameSize:104,date:'band',rule:'bold'},
 {key:'datehero',name:'Save the date',align:'center',start:.15,end:.92,margin:135,title:49,nameSize:125,date:'bigdate',rule:'flourish'},
 {key:'side',name:'Asymmetric editorial',align:'right',start:.13,end:.94,margin:145,title:48,nameSize:118,date:'split',rule:'right'},
 {key:'vertical',name:'Editorial compact',align:'center',start:.11,end:.91,margin:170,title:63,nameSize:100,date:'ticket',rule:'dots'},
];
const scheme=[0,1,2,3,4,5,6,7,8,9,1,7,5,15,10,10,3,0,6,10,6,3,0,10,15,1,5,8,4,5,11,14,10,6,10,5,12,6,7,0,9,3,13,16,2,5,1,15,14,8];
function getProfile(d){const ci=cat(d.category).index,base=scheme[d.recipe]??0;if(d.occasion!=null){const i=d.occasionLayout,align=['center','center','left','right','center','center','center','left','center','right'][i],types=['heirloom','script','letter','side','deco','datehero','type','letter','formal','vertical'];return {key:types[i],name:d.layoutName,align,start:[.17,.14,.16,.14,.16,.16,.14,.16,.17,.13][i],end:.90,margin:140,title:[39,35,46,49,47,39,57,38,58,60][i],nameSize:[112,137,109,115,112,116,134,121,101,107][i],date:['line','plain','line','split','line','bigdate','plain','split','line','plain'][i],rule:['diamond','flourish','left','right','diamond','hairline','hairline','left','diamond','dots'][i]}};if(isAtelier(d)){const m=atelierMode(d),v=m>=6?m-6:m,align=m===0?'left':m===1?'center':m===2?'center':m===3?'right':m===4?'center':m===5?'left':['center','left','right','center'][v%4];return {key:'atelier',name:'Atelier premium',align,start:.125,end:.94,margin:120,title:m===0?47:40,nameSize:m===0?123:m===1?110:130,date:m===1?'split':'line',rule:m===1?'diamond':m===2?'flourish':'hairline'}};if(d.photocentric)return PROFILE[12];if(d.category==='corporate')return PROFILE[[14,7,11,4,16][(d.recipe+ci)%5]];if(d.category==='birthday'&&(d.style==='Playful'||d.style==='Dreamy'))return PROFILE[[10,13,17,7][d.recipe%4]];if(d.style==='Islami')return PROFILE[[5,0,9,15][(d.recipe+ci)%4]];if(d.category==='graduation'&&d.style!=='Floral')return PROFILE[[14,7,11,4,15][d.recipe%5]];return PROFILE[base]}
function legacyBlockText(c,text,box0,opt){if(!text)return;const {x,y,w,h}=box0,{family,preferred,min=13,align='center',color,spacing=1.17}=opt;let fs=Math.min(preferred,h*.91),ls;while(true){font(c,fs,'400',family);ls=wrapLines(c,String(text),w);if(ls.length*fs*spacing<=h||fs<=min)break;fs-=1.25}
 const lh=Math.min(fs*spacing,h/Math.max(1,ls.length));c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;const xx=align==='left'?x:align==='right'?x+w:x+w/2;const yy=y+(h-ls.length*lh)/2+lh*.5;ls.forEach((s,i)=>c.fillText(s,xx,yy+i*lh,w))}
let activeLayers=null;
function blockText(c,text,box0,opt){
 if(!text)return;
 if(activeLayers&&opt.key){activeLayers.push({key:opt.key,text:String(text),box:{...box0},opt:{...opt}});return}
 legacyBlockText(c,text,box0,opt);
}
function ruleArt(c,kind,X,w,y,col,ink){if(kind==='left'||kind==='right'||kind==='bold'){const len=w*(kind==='bold'?.30:.24),x=kind==='right'?X+w-len:X;line(c,[[x,y],[x+len,y]],col,kind==='bold'?5:2);return}
 if(kind==='diamond'){line(c,[[X+w*.23,y],[X+w*.45,y]],col,2);diamond(c,X+w*.5,y,10,col,null);line(c,[[X+w*.55,y],[X+w*.77,y]],col,2);return}
 if(kind==='dots'){for(let j=0;j<5;j++)ellipse(c,X+w*.5+(j-2)*20,y,4,4,0,col);return}
 if(kind==='flourish'){ribbon(c,X+w*.5,y,w*.31,9,col);return}line(c,[[X+w*.38,y],[X+w*.62,y]],col,1.6)
}
function photoSlotV3(d,H,pr,opt,start){if(!opt.photo)return null;if(d.photocentric)return {x:0,y:0,w:1000,h:H*.365,shape:'rectangle'};const shape=d.photoShape||'rectangle',h=H*Math.min(.19,Math.max(.13,start-.035)),w=Math.min(320,h*1.24);return {x:500-w/2,y:H*.025,w,h,shape}}
function renderUserPhoto(c,opt,z,ac){if(!opt.photo||!z)return;let im=opt.photo,iw=im.width,ih=im.height,k=Math.max(z.w/iw,z.h/ih)*(opt.zoom||100)/100,dw=iw*k,dh=ih*k;c.save();outline(c,z.x,z.y,z.w,z.h,z.shape,18);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,z.x+(z.w-dw)*(opt.px??50)/100,z.y+(z.h-dh)*(opt.py??50)/100,dw,dh);c.restore();if(z.x>0){outline(c,z.x,z.y,z.w,z.h,z.shape,18);c.strokeStyle=ac;c.lineWidth=2.4;c.stroke()}}
// V6 — 10 genuinely different composition structures, 5 art directions per occasion.
// The same renderer is used by the catalogue, editor and export.
function occasionSceneV6(d){return artworks.get('scene-v6-'+d.occasionScene)||artworks.get('occasion-'+d.occasionArtId)}
function v6Clip(c,z){c.beginPath();const {x,y,w,h,shape}=z;
 if(shape==='oval'){c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)}
 else if(shape==='arch'){c.moveTo(x,y+h);c.lineTo(x,y+h*.49);c.bezierCurveTo(x,y-h*.15,x+w,y-h*.15,x+w,y+h*.49);c.lineTo(x+w,y+h);c.closePath()}
 else if(shape==='waveTop'){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h*.77);c.bezierCurveTo(x+w*.65,y+h*1.16,x+w*.27,y+h*.65,x,y+h);c.closePath()}
 else if(shape==='waveBottom'){c.moveTo(x,y+h*.20);c.bezierCurveTo(x+w*.32,y-h*.13,x+w*.62,y+h*.27,x+w,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath()}
 else if(shape==='slant'){c.moveTo(x+w*.23,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath()}
 else if(shape==='slantLeft'){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w*.76,y+h);c.lineTo(x,y+h);c.closePath()}
 else if(shape==='diamond'){c.moveTo(x+w/2,y);c.lineTo(x+w,y+h/2);c.lineTo(x+w/2,y+h);c.lineTo(x,y+h/2);c.closePath()}
 else{c.rect(x,y,w,h)}
}
function v6Layout(d,H){
 const m=d.occasionLayout,v=d.occasionMotif;const z=(x,y,w,h,shape='rect')=>({x,y:y*H,w,h:h*H,shape});const b=(x,y,w,h,a='center')=>({x,y:y*H,w,h:h*H,align:a});
 // Distinct artwork-to-type relationships: top, bottom, left, right, central medallion,
 // date-led poster, full-bleed, seal editorial, asymmetric wave, and collage.
 switch(m){
 case 0:return {art:z(0,0,1000,.31+v*.013,v%2?'waveTop':'rect'),head:b(72,.335+v*.013,856,.17,'center'),body:b(96,.515+v*.009,808,.425-v*.009,'center'),kind:'two'};
 case 1:return {art:z(0,.73-v*.012,1000,.27+v*.012,v%2?'waveBottom':'rect'),head:b(80,.055,840,.20,v%2?'left':'center'),body:b(95,.275,810,.415-v*.01,v%2?'left':'center'),kind:'two'};
 case 2:return {art:z(690-v*13,0,310+v*13,1,v%2?'slant':'rect'),head:b(62,.07,575-v*8,.255,'left'),body:b(62,.34,575-v*8,.58,'left'),kind:'line'};
 case 3:return {art:z(0,0,320+v*12,1,v%2?'slantLeft':'rect'),head:b(373+v*9,.085,558-v*9,.235,'right'),body:b(373+v*9,.345,558-v*9,.565,'right'),kind:'line'};
 case 4:return {art:z(245-v*15,.225,510+v*30,.265,v===1?'diamond':v===2?'arch':'oval'),head:b(70,.045,860,.163,'center'),body:b(88,.515,824,.425,'center'),kind:'two'};
 case 5:return {art:z(0,.76,1000,.24,'waveBottom'),head:b(65,.06,870,.20,v%2?'center':'left'),body:b(65,.29,870,.435,'left'),kind:'date'};
 case 6:{let a=C.occasionArtwork?.[d.occasionArtId]?.safe||[.18,.82,.13,.88];if(d.occasionFlip)a=[1-a[1],1-a[0],a[2],a[3]];let x=(a[0]+.025)*1000,w=(a[1]-a[0]-.05)*1000,y=a[2]+.015,h=a[3]-y-.035;return {art:z(0,0,1000,1),head:b(x,y,w,h*.29,v%2?'left':'center'),body:b(x,y+h*.31,w,h*.69,v%2?'left':'center'),kind:'line',full:true}}
 case 7:return {art:z(675,.038,250,.19,v%2?'arch':'oval'),head:b(66,.06,555,.21,'left'),body:b(85,.315,830,.59,'left'),kind:'date'};
 case 8:return {art:z(425,0,575,.345+v*.014,v%2?'slant':'waveTop'),head:b(58,.075,410,.25,'left'),body:b(74,.405+v*.012,852,.535-v*.012,'center'),kind:'two'};
 default:return {art:z(80,.065,340,.25,v%2?'arch':'oval'),art2:z(325,.16,220,.16,'oval'),head:b(500,.065,435,.25,'right'),body:b(74,.40,852,.535,'left'),kind:'date'};
 }
}
function v6Art(c,d,H,cols,opt,l){
 const [bg,p,ink,ac]=cols,W=1000,mode=d.occasionLayout,v=d.occasionMotif,rand=seeded(d.seed);
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,bg);g.addColorStop(.6,p);g.addColorStop(1,bg);c.fillStyle=g;c.fillRect(0,0,W,H);
 // Paper finish and graphic field are independently generated, not a shared date card.
 if(opt.decor!==false&&!l.full){
 c.save();c.globalAlpha=(opt.artOpacity??100)/100;
 if(v===0){for(let i=0;i<650;i++){ellipse(c,rand()*W,rand()*H,1.6,.8,0,rgba(ink,.075))}line(c,[[36,36],[964,36]],rgba(ac,.72),1);line(c,[[36,H-36],[964,H-36]],rgba(ac,.72),1)}
 else if(v===1){for(let i=0;i<14;i++){line(c,[[i*80,0],[i*80+H*.32,H]],rgba(ac,.09),2)}for(const [x,y] of [[42,42],[958,H-42]]){diamond(c,x,y,21,ac,null);diamond(c,x,y,13,bg,null)}}
 else if(v===2){const a=rgba(ac,.18);drawPath(c,p=>{p.moveTo(0,0);p.lineTo(220,0);p.lineTo(0,H*.24);p.closePath()},a,null);drawPath(c,p=>{p.moveTo(W,H);p.lineTo(705,H);p.lineTo(W,H*.71);p.closePath()},a,null);for(let j=0;j<4;j++)line(c,[[W-j*11,H*.74],[735-j*11,H]],rgba(ac,.5),3)}
 else if(v===3){for(const [x,y,a] of [[16,H*.27,0],[984,H*.77,Math.PI]]){vine(c,x,y,H*.25,a,ink,ac,'leaf');for(let j=0;j<3;j++)bloom(c,x+(x<500?1:-1)*(13+j*15),y+(j-1)*35,19+j*5,ink,ac,8,1)}for(let j=0;j<2;j++){line(c,[[27+j*10,0],[27+j*10,H]],rgba(ac,.33),1);line(c,[[973-j*10,0],[973-j*10,H]],rgba(ac,.33),1)}}
 else{for(let j=0;j<5;j++){ellipse(c,-110,H*.095,190+j*25,H*.12+j*20,.4,null,rgba(ac,.28),2);ellipse(c,1110,H*.91,190+j*25,H*.12+j*20,.4,null,rgba(ac,.28),2)}for(let j=0;j<15;j++){let x=j%2?rand()*40:960+rand()*40;star(c,x,rand()*H,3+rand()*7,rgba(ac,.5),4)}}
 c.restore();
 }
 let im=l.full?artworks.get('occasion-'+d.occasionArtId):occasionSceneV6(d);
 const paint=(z,source,flip,photo=false)=>{if(!z)return;c.save();v6Clip(c,z);c.clip();if(source){if(photo){const k=Math.max(z.w/source.width,z.h/source.height)*(opt.zoom||100)/100,dw=source.width*k,dh=source.height*k;c.fillStyle=p;c.fillRect(z.x,z.y,z.w,z.h);c.drawImage(source,z.x+(z.w-dw)*(opt.px??50)/100,z.y+(z.h-dh)*(opt.py??50)/100,dw,dh)}
 else{c.globalAlpha=(opt.artOpacity??100)/100;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(flip){c.translate(z.x*2+z.w,0);c.scale(-1,1)}if(l.full)c.drawImage(source,z.x,z.y,z.w,z.h);else cover(c,source,z.x,z.y,z.w,z.h,.45+(v%3)*.05,.4+(mode%3)*.1)}}else{c.fillStyle=rgba(ac,.15);c.fillRect(z.x,z.y,z.w,z.h);occasionEmblem(c,d.occasion,v,z.x+z.w*.5,z.y+z.h*.5,Math.min(z.w,z.h)/190,cols)}c.restore();if(!l.full&&['oval','arch','diamond'].includes(z.shape)){v6Clip(c,z);c.strokeStyle=ac;c.lineWidth=4;c.stroke()}};
 if(l.full){
  if(opt.decor!==false){paint(l.art,im,d.occasionFlip);if(bg!==d.colors[0]||p!==d.colors[1]){c.save();c.globalCompositeOperation='color';c.globalAlpha=.36;c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}}
  if(opt.photo){const h=l.head.y*.80,w=Math.min(200,h*1.25);if(h>40)paint({x:500-w/2,y:Math.max(12,l.head.y*.08),w,h,shape:'oval'},opt.photo,false,true)}
 }else{
  if(opt.decor!==false||opt.photo)paint(l.art,opt.photo||im,d.occasionFlip,!!opt.photo);
  if(l.art2&&opt.decor!==false){const opposite=d.occasionScene===d.occasion?12+d.occasion:d.occasion;const alt=artworks.get('scene-v6-'+opposite)||artworks.get('occasion-'+d.occasionArtId);paint(l.art2,alt||im,!d.occasionFlip)}
 }
}
function v6Draw(c,d,data,opt,H,cols){
 const l=v6Layout(d,H),[bg,p,ink,ac]=cols,v=d.occasionMotif,m=d.occasionLayout,s=opt.fontSizes||{},scale=Math.min(1,H/1414),sz=(key,n)=>n*(s[key]||100)/100*scale;
 v6Art(c,d,H,cols,opt,l);
 const tf=opt.titleFont||d.titleFont,nf=opt.font||d.font,bf=opt.bodyFont||d.bodyFont,acc=ac;
 const put=(key,txt,B,preferred,family,color=ink,align=B.align||'center')=>blockText(c,txt,B,{key,family,preferred,align,color,min:13,spacing:1.07});
 const sub=(B,x,y,w,h)=>({x:B.x+B.w*x,y:B.y+B.h*y,w:B.w*w,h:B.h*h,align:B.align});
 const text=(key,B,txt,x,y,w,h,preferred,family,color=ink,align=B.align)=>put(key,txt,sub(B,x,y,w,h),preferred,family,color,align);
 const title=v===2||m===5||m===7?(data.title||'').toUpperCase():data.title;
 const titleSize=[43,44,65,42,52][v],nameSize=[120,105,132,118,108][v];
 text('title',l.head,title,0,0,1,.34,sz('title',titleSize),tf,acc);
 text('name',l.head,data.name,0,.34,1,.66,sz('name',nameSize),nf,ink);
 if(opt.decor!==false){const Y=l.head.y+l.head.h+H*.009;let x=l.head.x,w=l.head.w;if(l.head.align==='center'){x+=w*.32;w*=.36}else{w*=.28;if(l.head.align==='right')x=l.head.x+l.head.w-w}line(c,[[x,Y],[x+w,Y]],acc,v===2?4:1.7);if(v===1||v===3)diamond(c,x+w/2,Y,6,acc,null)}
 const B=l.body,time=(data.time?'Pukul '+data.time:'')+(data.until?' – '+data.until:'')+(data.time?' WIB':'');
 const rec=data.recipient?'Kepada '+data.recipient:'';
 const endText=[['closing',data.closing],['host',data.host],['rsvp',data.rsvp?'RSVP: '+data.rsvp:'']].filter(x=>x[1]);
 text('recipient',B,rec,0,0,1,.087,sz('body',26),bf);
 text('intro',B,data.intro,0,.09,1,.195,sz('body',33),bf);
 const y=.30,h=.245;
 if(l.kind==='date'){
   const parts=(data.date||'').split('-'),dd=parts.length===3?parts[2]:'';
   text('day',B,dd||dateText(data.date),0,y,.25,h,sz('detail',124),nf,acc,'center');
   const month=dd?dateText(data.date).replace(new RegExp('\\b'+Number(dd)+'\\b'),'').replace(/,\s+/g,', ').trim():dateText(data.date);
   if(opt.decor!==false)line(c,[[B.x+B.w*.29,B.y+B.h*y],[B.x+B.w*.29,B.y+B.h*(y+h)]],acc,2.3);
   text('date',B,month,.33,y,.67,h*.48,sz('detail',42),tf);
   text('time',B,time,.33,y+h*.5,.67,h*.48,sz('detail',30),bf);
 }else if(l.kind==='two'&&B.w>=760){
   text('date',B,dateText(data.date),0,y,.57,h*.54,sz('detail',43),nf,ink,'center');
   text('time',B,time,.60,y,.40,h*.54,sz('detail',33),bf,acc,'center');
   if(opt.decor!==false){line(c,[[B.x+B.w*.585,B.y+B.h*y],[B.x+B.w*.585,B.y+B.h*(y+h*.56)]],acc,1.6)}
   text('agenda',B,data.agenda,0,y+h*.57,1,h*.39,sz('detail',31),tf,acc);
 }else{
   text('date',B,dateText(data.date),0,y,1,h*.56,sz('detail',44),nf,ink);
   text('time',B,time,0,y+h*.56,1,h*.44,sz('detail',30),bf,acc);
 }
 const dY=.555;
 if(l.kind==='two'&&B.w>=760){text('venue',B,data.venue,0,dY,1,.12,sz('detail',43),nf);text('address',B,data.address,0,dY+.12,1,.115,sz('body',30),bf);}
 else{ text('agenda',B,data.agenda,0,dY,1,.07,sz('detail',30),tf,acc);text('venue',B,data.venue,0,dY+.075,1,.105,sz('detail',40),nf);text('address',B,data.address,0,dY+.18,1,.115,sz('body',27),bf)}
 const endY=l.kind==='two'&&B.w>=760?.79:.85,remain=1-endY;
 const weights=endText.length===3?[.40,.35,.25]:endText.length===2?[.58,.42]:[1];let pos=endY;
 endText.forEach(([key,t],i)=>{const h2=remain*(weights[i]||.33);text(key,B,t,0,pos,1,h2,sz(i===0?'body':'detail',i===0?26:29),i===0?bf:nf,i===endText.length-1&&data.rsvp?acc:ink);pos+=h2});
}

// V8 Couture: open compositions, isolated artwork, hand-designed layout geometry.
// No center date card; all editable text is captured by the existing layer engine.
function requestCouture(d){
 const i=d.coutureArt,asset=C.coutureArt?.[i],k='couture-'+i;if(!asset)return Promise.resolve();
 if(artPromises.has(k))return artPromises.get(k);
 const im=new Image();im.src='data:image/webp;base64,'+asset;
 const promise=im.decode().then(()=>{artworks.set(k,im);return im}).catch(()=>null);
 artPromises.set(k,promise);return promise;
}
function coutureLayout(d,H){
 const b=(x,y,w,h,align='center')=>({x,y:y*H,w,h:h*H,align}),a=(x,y,w,h,shape='open')=>({x,y:y*H,w,h:h*H,shape});
 // Every structure has deliberate type/art relationships, including narrow editorials, paired margins,
 // full-width open covers, split reading columns, portraits, and date-led arrangements.
 switch(d.coutureMode){
 case 0:return {head:b(112,.30,776,.19),body:b(118,.515,764,.424),art:[a(205,-.035,590,.34)],kind:'stack',orn:0};
 case 1:return {head:b(94,.08,525,.25,'left'),body:b(94,.36,525,.56,'left'),art:[a(630,.10,400,.36),a(640,.515,400,.36)],kind:'stack',orn:1};
 case 2:return {head:b(410,.105,505,.23,'right'),body:b(410,.36,505,.56,'right'),art:[a(-30,.11,420,.36),a(-44,.54,420,.36)],kind:'stack',orn:2};
 case 3:return {head:b(80,.125,840,.20),body:b(140,.37,720,.50),art:[a(-42,-.055,330,.245),a(760,.79,290,.235)],kind:'split',orn:3};
 case 4:return {head:b(80,.055,840,.23,'left'),body:b(84,.33,500,.59,'left'),art:[a(585,.43,450,.42)],kind:'date',orn:4};
 case 5:return {head:b(105,.255,790,.22),body:b(130,.50,740,.43),art:[a(340,.015,320,.23,'seal')],kind:'split',orn:5};
 case 6:return {head:b(72,.07,440,.275,'left'),body:b(80,.41,840,.51,'left'),art:[a(520,.055,440,.315,'arch')],kind:'columns',orn:6};
 case 7:return {head:b(145,.095,710,.225),body:b(155,.375,690,.53),art:[a(-95,.035,240,.30),a(855,.66,240,.30)],kind:'split',orn:7};
 case 8:return {head:b(80,.32,840,.20,'center'),body:b(90,.56,820,.39),art:[a(20,-.015,960,.31)],kind:'columns',orn:8};
 case 9:return {head:b(180,.21,640,.20),body:b(180,.44,640,.45),art:[a(320,-.025,360,.235)],kind:'stack',orn:9};
 case 10:return {head:b(108,.07,784,.22),body:b(92,.54,816,.395),art:[a(80,.29,415,.245),a(515,.29,405,.245)],kind:'columns',orn:10};
 case 11:return {head:b(150,.13,700,.22),body:b(168,.385,664,.50),art:[a(-45,.79,325,.25),a(760,-.045,295,.235)],kind:'stack',orn:11};
 case 12:return {head:b(70,.055,650,.265,'left'),body:b(76,.365,840,.55,'left'),art:[a(710,.015,300,.235)],kind:'date',orn:12};
 case 13:return {head:b(85,.07,610,.24,'left'),body:b(385,.375,540,.55,'right'),art:[a(-40,.36,405,.57)],kind:'stack',orn:13};
 case 14:return {head:b(82,.075,836,.21),body:b(90,.31,820,.47),art:[a(352,.80,296,.22)],kind:'date',orn:14};
 case 15:return {head:b(130,.125,750,.25,'left'),body:b(135,.41,730,.50,'left'),art:[a(680,-.035,360,.19)],kind:'columns',orn:15};
 case 16:return {head:b(78,.31,844,.20),body:b(110,.535,780,.41),art:[a(220,.025,560,.265)],kind:'split',orn:16};
 case 17:return {head:b(90,.09,820,.215),body:b(120,.335,760,.55),art:[a(-90,.25,225,.40),a(864,.25,225,.40)],kind:'stack',orn:17};
 case 18:return {head:b(170,.19,660,.205),body:b(155,.425,690,.48),art:[a(-65,-.04,345,.24),a(755,.81,320,.235)],kind:'split',orn:18};
 default:return {head:b(75,.065,850,.205),body:b(80,.31,840,.425),art:[a(60,.745,880,.29)],kind:'columns',orn:19};
 }
}
function coutureFit(c,im,z,flip=false){
 const ratio=Math.min(z.w/im.width,z.h/im.height),w=im.width*ratio,h=im.height*ratio,cx=z.x+z.w/2,cy=z.y+z.h/2;c.save();
 if(flip){c.translate(cx*2,0);c.scale(-1,1)}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,cx-w/2,cy-h/2,w,h);c.restore();
}
function coutureLeaf(c,x,y,len,rotation,ink,acc){
 c.save();c.translate(x,y);c.rotate(rotation);drawPath(c,p=>{p.moveTo(0,0);p.bezierCurveTo(-len*.08,-len*.32,len*.14,-len*.68,0,-len)},null,rgba(ink,.52),2);
 for(let j=1;j<7;j++){const s=j%2===0?1:-1,t=-j*len/7,rx=len*(.17-.012*j),ry=rx*.54;ellipse(c,s*rx*.62,t,rx,ry,s*.65,rgba(acc,.36+j*.035),rgba(ink,.24),1.3)}
 c.restore();
}
function coutureBackdrop(c,d,H,cols,opt,l){
 const [bg,p,ink,ac]=cols,m=d.coutureMode,R=seeded(d.seed),accent=rgba(ac,.76),light=rgba(ac,.20),lineColor=rgba(ac,.68),fade=rgba(ac,.08);
 const g=c.createLinearGradient(0,0,m%2?1000:480,H);g.addColorStop(0,bg);g.addColorStop(.64,m%4===2?p:bg);g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,0,1000,H);
 if(opt.decor!==false){
 c.save();c.globalAlpha=(opt.artOpacity??100)/100;
 // Fine paper fibers, letterpress, contour lines, lacquer borders, geometric inlays, individual motifs.
 for(let i=0;i<380;i++){const x=R()*1000,y=R()*H;c.fillStyle=rgba(ink,.03+R()*.035);c.fillRect(x,y,1+R()*2,1)}
 const border=(inset,width,color=lineColor)=>{c.lineWidth=width;c.strokeStyle=color;c.strokeRect(inset,inset,1000-2*inset,H-2*inset)};
 const strokeArc=(x,y,rx,ry,rot=0)=>ellipse(c,x,y,rx,ry,rot,null,lineColor,2.2);
 const sweep=(x1,y1,x2,y2,x3,y3,x4,y4,color=accent,width=2)=>drawPath(c,p=>{p.moveTo(x1,y1);p.bezierCurveTo(x2,y2,x3,y3,x4,y4)},null,color,width);
 switch(m){
 case 0:for(let j=0;j<5;j++){sweep(20,j*13,190,H*.19,18,H*.68,104,H-j*13,rgba(ac,.25),2);sweep(980,j*13,810,H*.19,982,H*.68,896,H-j*13,rgba(ac,.25),2)};break;
 case 1:drawPath(c,p=>{p.moveTo(665,0);p.bezierCurveTo(530,H*.34,870,H*.72,645,H);p.lineTo(1000,H);p.lineTo(1000,0);p.closePath()},rgba(ac,.14),null);for(let j=0;j<5;j++)sweep(670+j*14,0,540+j*14,H*.35,880+j*14,H*.72,650+j*14,H,lineColor,1.3);break;
 case 2:drawPath(c,p=>{p.moveTo(0,0);p.lineTo(385,0);p.bezierCurveTo(510,H*.38,200,H*.70,400,H);p.lineTo(0,H);p.closePath()},rgba(ac,.12),null);for(let j=0;j<6;j++)sweep(350+j*13,0,480+j*13,H*.4,220+j*13,H*.72,360+j*13,H,lineColor,1.4);break;
 case 3:border(35,1.3);border(46,2);for(const [x,y,rt] of [[47,H-47,0],[953,47,Math.PI]]){coutureLeaf(c,x,y,175,rt,ink,ac);coutureLeaf(c,x,y,145,rt+Math.PI/2,ink,ac)};break;
 case 4:for(let j=0;j<7;j++)line(c,[[640+j*42,H*.31],[725+j*42,H*.99]],rgba(ac,.12),8);line(c,[[65,H*.31],[485,H*.31]],accent,4);break;
 case 5:strokeArc(500,H*.13,175,H*.13);strokeArc(500,H*.13,189,H*.14);for(let j=0;j<8;j++)diamond(c,500+Math.sin(j*Math.PI/4)*204,H*.13+Math.cos(j*Math.PI/4)*H*.15,6,ac,null);break;
 case 6:line(c,[[50,H*.375],[950,H*.375]],lineColor,1.3);for(let j=0;j<6;j++)line(c,[[50+j*12,H*.015],[50+j*12,H*.31]],rgba(ac,.18),2);break;
 case 7:for(let j=0;j<6;j++){sweep(-25,H*.04+j*18,255,H*.20+j*18,-130,H*.75+j*18,56,H*.99+j*18,rgba(ac,.28),3);sweep(1025,H*.02+j*18,780,H*.2+j*18,1130,H*.75+j*18,944,H*.99+j*18,rgba(ac,.28),3)}break;
 case 8:drawPath(c,p=>{p.moveTo(0,0);p.lineTo(1000,0);p.lineTo(1000,H*.29);p.bezierCurveTo(750,H*.24,260,H*.33,0,H*.265);p.closePath()},rgba(ac,.11),null);sweep(0,H*.29,260,H*.35,750,H*.27,1000,H*.32,lineColor,2);break;
 case 9:for(let j=0;j<3;j++){arch(c,105+j*13,H*.014+j*14,790-j*26,H*.945-j*25);c.strokeStyle=rgba(ac,.45+j*.12);c.lineWidth=2;c.stroke()}break;
 case 10:line(c,[[500,H*.30],[500,H*.515]],lineColor,2);line(c,[[70,H*.264],[930,H*.264]],lineColor,2);break;
 case 11:border(31,1.5);for(let j=0;j<37;j++){const y=H*(.024+j*.026);ellipse(c,47,y,13,9,0,null,rgba(ac,.32),1.4);ellipse(c,953,y,13,9,0,null,rgba(ac,.32),1.4)}break;
 case 12:drawPath(c,p=>{p.moveTo(750,0);p.lineTo(1000,0);p.lineTo(1000,H*.33);p.closePath()},rgba(ac,.17),null);line(c,[[70,H*.337],[930,H*.337]],accent,6);break;
 case 13:sweep(0,H*.31,370,H*.30,415,H*.83,295,H,accent,3);for(let j=0;j<4;j++)sweep(-30,H*.32+j*12,345,H*.31+j*12,395,H*.84+j*12,275,H+j*12,rgba(ac,.27),1.8);break;
 case 14:for(let j=0;j<4;j++){strokeArc(500,H*.91,180+j*16,H*.074+j*6,.02);strokeArc(500,-H*.085,405-j*19,H*.10+j*5,.02)}break;
 case 15:for(let j=0;j<14;j++)line(c,[[28+j*7,0],[28+j*7,H]],rgba(ink,.065),1);sweep(100,H*.045,300,H*.035,290,H*.05,530,H*.045,accent,3);break;
 case 16:drawPath(c,p=>{p.moveTo(0,0);p.lineTo(1000,0);p.lineTo(1000,H*.085);p.bezierCurveTo(720,H*.02,260,H*.19,0,H*.10);p.closePath()},rgba(ac,.23),null);sweep(0,H*.105,270,H*.20,700,H*.025,1000,H*.085,lineColor,3);break;
 case 17:border(26,1.3);border(38,2);for(let j=0;j<4;j++){diamond(c,68+j*10,H*.14,7,rgba(ac,.5),null);diamond(c,932-j*10,H*.86,7,rgba(ac,.5),null)}break;
 case 18:for(let j=0;j<3;j++){coutureLeaf(c,25+j*12,H*.27,180+j*12,.2+j*.3,ink,ac);coutureLeaf(c,970-j*10,H*.75,190+j*12,Math.PI+.2+j*.27,ink,ac)}break;
 case 19:line(c,[[66,H*.735],[934,H*.735]],accent,2.4);for(let j=0;j<4;j++)sweep(0,H*.90+j*12,280,H*.72+j*12,730,H*1.04+j*12,1000,H*.85+j*12,rgba(ac,.36),2);break;
 }
 // Theme-specific subtle engraved ornaments are confined to margins.
 const theme=d.coutureTheme,isIslam=[2,4,15,16,17].includes(theme),kids=[3,10,11].includes(theme),biz=[6,9,14,18].includes(theme);
 for(const [x,y] of [[53,H*.05],[947,H*.95]]){
  if(isIslam){for(let k=0;k<8;k++){const z=k*Math.PI/4;diamond(c,x+Math.cos(z)*15,y+Math.sin(z)*15,8,rgba(ac,.45),null)}}
  else if(kids){star(c,x,y,15,rgba(ac,.8),5);star(c,x+(x<500?22:-22),y+(y<H/2?24:-24),8,rgba(ac,.55),4)}
  else if(biz){for(let k=0;k<3;k++)diamond(c,x,y+(k-1)*15,7,rgba(ac,.52),null)}
  else{flower(c,x,y,17,ink,ac,1)}
 }
 const dark=[6,9,14,17].includes(m),foil=rgba(ac,.78);
 if(dark){ 
  // Hand-painted gilded corner filigree and inlaid crescent motifs, not a rectangular center card.
  for(const [x,y,a] of [[56,60,0],[944,H-60,Math.PI]]){
   c.save();c.translate(x,y);c.rotate(a);for(let j=0;j<3;j++){const r=32+j*16;ellipse(c,0,0,r,r*.68,.55,null,rgba(ac,.26+j*.15),2);}
   for(let j=0;j<4;j++){petal(c,0,0,70,15,j*Math.PI/8+.5,rgba(ac,.35),foil);}
   c.restore();
  }
  if(m===9){for(let j=0;j<14;j++){const a=Math.PI+j*Math.PI/13;star(c,500+Math.cos(a)*365,H*.30+Math.sin(a)*H*.26,5+j%3*2,rgba(ac,.65),4)}}
 }
 const im=artworks.get('couture-'+d.coutureArt);
 for(let i=0;i<l.art.length;i++){
  const z=l.art[i],source=i===1?(artworks.get('couture-'+(d.coutureTheme*4+(d.coutureArt+1)%4))||im):im;if(source){
   if(z.shape==='seal'||z.shape==='arch'){c.save();if(z.shape==='arch'){arch(c,z.x+10,z.y+7,z.w-20,z.h-14);c.strokeStyle=accent;c.lineWidth=2;c.stroke();}else ellipse(c,z.x+z.w/2,z.y+z.h/2,z.w*.42,z.h*.44,0,rgba(bg,.55),lineColor,2);c.restore()}
   coutureFit(c,source,z,i===1);
  }else{
   // Offline fallback is a structured letterpress illustration instead of a bare placeholder.
   const x=z.x+z.w/2,y=z.y+z.h/2,len=Math.min(z.w,z.h)*.28;
   for(let j=0;j<5;j++){const a=(j-2)*.6;coutureLeaf(c,x,y+len*.6,len*1.4,a,ink,ac)}
   bloom(c,x,y,len*.7,ink,ac,kids?6:9,0);
  }
 }
 c.restore();
 }
 if(opt.photo){const z=l.art[0],w=Math.min(z.w*.78,500),h=Math.min(z.h*.88,H*.40),x=z.x+(z.w-w)/2,y=clamp(z.y+(z.h-h)/2,10,H-h-10);renderUserPhoto(c,opt,{x:clamp(x,12,988-w),y,w,h,shape:m===9||m===6?'arch':'oval'},ac)}
}
function coutureDraw(c,d,data,opt,H,cols){
 const l=coutureLayout(d,H),[bg,p,ink,ac]=cols,m=d.coutureMode,s=opt.fontSizes||{},ratio=Math.min(1,H/1414);
 coutureBackdrop(c,d,H,cols,opt,l);
 const T=opt.titleFont||d.titleFont,F=opt.font||d.font,B=opt.bodyFont||d.bodyFont;
 const put=(key,txt,b,size,font,color=ink,align=b.align||'center',k='body')=>blockText(c,txt,b,{key,family:font,preferred:size*(s[k]||100)/100*ratio,align,color,min:13,spacing:1.11});
 const sub=(b,x,y,w,h,a=b.align)=>({x:b.x+x*b.w,y:b.y+y*b.h,w:b.w*w,h:b.h*h,align:a});
 const head=l.head,body=l.body;
 const title=[4,6,12,15,17].includes(m)?String(data.title||'').toUpperCase():data.title;
 const nSizes=[126,112,115,128,145,128,105,130,122,118,122,130,155,117,130,139,126,123,124,128];
 put('title',title,sub(head,0,0,1,.28),[4,6,12,15].includes(m)?52:37,T,ac,head.align,'title');
 // The poster layout's silhouette remains open: no card behind typography.
 put('name',data.name,sub(head,0,.30,1,.70),nSizes[m],F,ink,head.align,'name');
 if(opt.decor!==false){const y=head.y+head.h+H*.010;let x=head.x,w=head.w;if(head.align==='center'){x+=w*.32;w*=.36}else if(head.align==='right'){x+=w*.67;w*=.33}else w*=.32;line(c,[[x,y],[x+w,y]],rgba(ac,.68),m===12?4:1.6);if([0,3,5,9,11,16,18].includes(m))diamond(c,x+w*.5,y,5,ac,null)}
 const rec=data.recipient?'Kepada '+data.recipient:'',time=(data.time?'Pukul '+data.time:'')+(data.until?' – '+data.until:'')+(data.time?' WIB':'');
 const closing=data.closing,host=data.host,rsvp=data.rsvp?'RSVP: '+data.rsvp:'';
 const txt=(key,t,x,y,w,h,size,font,color=ink,align=body.align,k='body')=>put(key,t,sub(body,x,y,w,h,align),size,font,color,align,k);
 const finish=(y=.78)=>{const rest=1-y,items=[['closing',closing,B,25],['host',host,F,30],['rsvp',rsvp,B,22]].filter(x=>x[1]);const unit=rest/(items.length||1);for(let i=0;i<items.length;i++){const [key,t,font,size]=items[i];txt(key,t,0,y+i*unit,1,unit,size,font,key==='rsvp'?ac:ink,body.align,key==='host'?'detail':'body')}};
 if(l.kind==='columns'&&body.w>=760){
   txt('recipient',rec,0,0,1,.065,25,B);
   txt('intro',data.intro,0,.07,1,.19,32,B);
   txt('date',dateText(data.date),0,.29,.48,.13,42,F,ink,'left','detail');
   txt('time',time,0,.43,.48,.10,27,B,ink,'left','detail');
   txt('agenda',data.agenda,.53,.29,.47,.10,29,T,ac,'right','detail');
   txt('venue',data.venue,.53,.39,.47,.13,39,F,ink,'right','detail');
   txt('address',data.address,.53,.53,.47,.15,27,B,ink,'right');
   if(opt.decor!==false)line(c,[[body.x+body.w*.5,body.y+body.h*.30],[body.x+body.w*.5,body.y+body.h*.67]],rgba(ac,.45),1.5);
   finish(.73);
 }else if(l.kind==='date'){
   const dd=data.date?.split('-')||[],day=dd.length===3?dd[2]:'';
   txt('recipient',rec,0,0,1,.075,25,B);txt('intro',data.intro,0,.08,1,.18,31,B);
   if(day){
    txt('day',day,0,.28,.22,.23,117,F,ac,'center','detail');
    const month=dateText(data.date).replace(new RegExp('\\b'+Number(day)+'\\b'),'').replace(/,\s+/g,', ').trim();
    txt('date',month,.28,.28,.72,.12,41,F,ink,body.align,'detail');
    txt('time',time,.28,.40,.72,.10,28,B,ac,body.align,'detail');
    if(opt.decor!==false)line(c,[[body.x+body.w*.245,body.y+body.h*.285],[body.x+body.w*.245,body.y+body.h*.49]],rgba(ac,.6),1.8);
   }else{txt('date',dateText(data.date),0,.28,1,.12,36,F,ink,body.align,'detail');txt('time',time,0,.4,1,.1,28,B,ac,body.align,'detail')}
   txt('agenda',data.agenda,0,.52,1,.075,29,T,ac,body.align,'detail');
   txt('venue',data.venue,0,.60,1,.10,39,F,ink,body.align,'detail');
   txt('address',data.address,0,.70,1,.10,27,B);finish(.82);
 }else{
   const compact=body.w<650;txt('recipient',rec,0,0,1,.065,24,B);txt('intro',data.intro,0,.07,1,.185,compact?28:32,B);
   if(l.kind==='split'&&!compact){
    txt('date',dateText(data.date),0,.28,.58,.14,42,F,ink,'center','detail');txt('time',time,.60,.28,.40,.14,28,B,ac,'center','detail');
    if(opt.decor!==false)line(c,[[body.x+body.w*.59,body.y+body.h*.29],[body.x+body.w*.59,body.y+body.h*.40]],rgba(ac,.55),1.5);
    txt('agenda',data.agenda,0,.44,1,.08,30,T,ac,body.align,'detail');txt('venue',data.venue,0,.53,1,.13,42,F,ink,body.align,'detail');txt('address',data.address,0,.66,1,.12,29,B);finish(.80);
   }else{
    txt('date',dateText(data.date),0,.275,1,.13,compact?36:43,F,ink,body.align,'detail');txt('time',time,0,.41,1,.084,29,B,ink,body.align,'detail');txt('agenda',data.agenda,0,.50,1,.09,29,T,ac,body.align,'detail');txt('venue',data.venue,0,.60,1,.11,41,F,ink,body.align,'detail');txt('address',data.address,0,.72,1,.11,26,B);finish(.845);
   }
 }
}

function drawInvitationBase(canvas,d,data,opt={},pixels){const preset=pixels||C.sizes[opt.size||'a5'];canvas.width=preset.w;canvas.height=preset.h;const c=canvas.getContext('2d',{alpha:false});const H=preset.h/preset.w*1000;const W=1000;c.scale(preset.w/W,preset.w/W);const cols=opt.colors||d.colors,[bg,p,ink,accent]=cols;if(d.couture){coutureDraw(c,d,data,opt,H,cols);return}if(d.occasion!=null){v6Draw(c,d,data,opt,H,cols);return}const pr=getProfile(d);let start=pr.start,end=pr.end,M=pr.margin,align=pr.align;const asset=C.artwork?.[d.artId??d.recipe],safe=d.occasion!=null?(C.occasionArtwork?.[d.occasionArtId]?.safe||[.17,.83,.16,.82]):isAtelier(d)?[.15,.85,.115,.935]:d.graphic!=null?[.15,.85,.16,.90]:(asset?.safe||[.14,.86,.18,.88]);let bounds=opt.decor!==false?safe:[.13,.87,.12,.92];if(d.mirror||d.occasionFlip)bounds=[1-bounds[1],1-bounds[0],bounds[2],bounds[3]];
 let L=bounds[0]*W,R=bounds[1]*W;start=d.photocentric?.39:Math.max(pr.start,bounds[2]);end=d.photocentric?.95:Math.min(pr.end,bounds[3]);if(end-start<.44&&!d.photocentric){start=bounds[2];end=bounds[3]}
 const photo=photoSlotV3(d,H,pr,opt,start),art=pageArt(c,d,H,cols,opt);if(!art&&opt.decor!==false){drawPaper(c,d,H,cols);ornament(c,d,H,cols)}
 if(photo){renderUserPhoto(c,opt,photo,accent);if(!d.photocentric)start=Math.max(start,(photo.y+photo.h)/H+.012)}
 const h=(end-start)*H, y0=start*H,w=R-L,x=L,k=Math.min(1,H/1414),s=opt.fontSizes||{},sz=(key,v)=>v*(s[key]||100)/100*k;
 // For photographed pages put editable typography on a solid/gradient editorial area. For artwork-rich pages retain original art.
 if(d.photocentric){const g=c.createLinearGradient(0,H*.365,0,H);g.addColorStop(0,bg);g.addColorStop(1,p);box(c,0,H*.365,1000,H*.635,g);if(!photo&&art){const a=artworks.get(d.artId??d.recipe);if(a){c.save();c.beginPath();c.rect(0,0,1000,H*.365);c.clip();c.globalAlpha=(opt.artOpacity??100)/100;c.drawImage(a,0,0,1000,H);c.restore()}}}
 const titleFace=opt.titleFont||d.titleFont||d.bodyFont, nameFace=opt.font||d.font, bodyFace=opt.bodyFont||d.bodyFont;const b=(key,txt,ry,rh,preferred,family,col=ink,a=align,pad=0)=>blockText(c,txt,{x:x+pad,y:y0+h*ry,w:w-pad*2,h:h*rh},{key,family,preferred,align:a,color:col,min:14});
 let title=data.title||'', name=data.name||'';
 if(pr.key==='modern'||pr.key==='formal'||pr.key==='ticket'||pr.key==='vertical')title=title.toUpperCase();
 // Every layout is derived from separately allocated text blocks. This preserves editable content with long names.
 const poster=['modern','formal','ticket','vertical','cutout'].includes(pr.key);
 let tH=poster?.125:.093,nH=poster?.172:.22; if(d.photocentric){tH=.09;nH=.19}
 b('title',title,0,tH,sz('title',pr.title),titleFace,accent);
 b('name',name,tH,nH,sz('name',pr.nameSize),nameFace,ink);
 const separator=tH+nH+.012;
 if(opt.decor!==false)ruleArt(c,pr.rule,x,w,y0+h*separator,accent,ink);
 const recY=separator+.017, introY=recY+.043, introH=poster?.105:.105;
 b('recipient',data.recipient?'Kepada '+data.recipient:'',recY,.043,sz('body',25),bodyFace,ink);
 b('intro',data.intro,introY,introH,sz('body',32),bodyFace,ink);
 const dy=introY+introH+.018,dh=.125;
   if(pr.date==='badge'||pr.date==='band'||pr.date==='ticket'){if(opt.decor!==false){const yy=y0+h*(dy+.005),lo=y0+h*(dy+dh-.004);line(c,[[x+w*.15,yy],[x+w*.85,yy]],rgba(accent,.62),1.5);diamond(c,x+w*.5,yy,5,accent,null);line(c,[[x+w*.23,lo],[x+w*.77,lo]],rgba(accent,.4),1.1)}b('date',dateText(data.date),dy+.008,dh*.49,sz('detail',45),nameFace,ink,'center',12);b('time',(data.time?'Pukul '+data.time:'')+(data.until?' – '+data.until:'')+' WIB',dy+dh*.53,dh*.39,sz('detail',29),bodyFace,accent,'center',12)}
 else if(pr.date==='split'||pr.date==='bigdate'){const dd=dateText(data.date);const part=data.date?.split('-')||[];const ddNum=part.length===3?part[2]:'';let right=ddNum?dd.replace(new RegExp('\\b'+Number(ddNum)+'\\b'),'').replace(/,\s+/g,', ').trim():dd;const time=(data.time||'')+(data.until?' – '+data.until:'');if(ddNum){blockText(c,ddNum,{x,y:y0+h*dy,w:w*.24,h:h*dh},{key:'day',family:nameFace,preferred:sz('detail',pr.date==='bigdate'?104:78),color:accent,align:'center',min:25});line(c,[[x+w*.26,y0+h*(dy+.013)],[x+w*.26,y0+h*(dy+dh-.013)]],accent,2);blockText(c,right,{x:x+w*.30,y:y0+h*dy,w:w*.70,h:h*dh*.54},{key:'date',family:titleFace,preferred:sz('detail',35),color:ink,align:'left'});blockText(c,'Pukul '+time+' WIB',{x:x+w*.30,y:y0+h*(dy+dh*.53),w:w*.70,h:h*dh*.42},{key:'time',family:bodyFace,preferred:sz('detail',28),color:ink,align:'left'})}else b('date',dd,dy,dh,sz('detail',40),nameFace,ink)}
 else{b('date',dateText(data.date),dy,dh*.55,sz('detail',45),nameFace,ink);b('time',(data.time?'Pukul '+data.time:'')+(data.until?' – '+data.until:'')+' WIB',dy+dh*.55,dh*.44,sz('detail',30),bodyFace,accent);if(pr.date==='line'&&opt.decor!==false){line(c,[[x,y0+h*dy],[x+w,y0+h*dy]],rgba(accent,.5),1.1)}}
 const detailY=dy+dh+.018;
 b('agenda',data.agenda,detailY,.047,sz('detail',31),titleFace,accent);b('venue',data.venue,detailY+.05,.06,sz('detail',42),nameFace,ink);b('address',data.address,detailY+.112,.067,sz('body',28),bodyFace,ink);
 const closingY=detailY+.183,remain=Math.max(.085,1-closingY);b('closing',data.closing,closingY,remain*.48,sz('body',27),bodyFace,ink);
 b('host',data.host,closingY+remain*.49,remain*.34,sz('detail',29),nameFace,ink);
 if(data.rsvp)b('rsvp','RSVP: '+data.rsvp,closingY+remain*.84,remain*.16,sz('body',21),bodyFace,accent);
}
// Text layers are independent from decorative artwork. Coordinates use the design's
// normalized width/height so preview, PNG, PDF and print share the same geometry.
let previewFrame=null, layerSelection=null, dragLayer=null, layerRAF=0, layerHits=[];
let undoLayers=[],redoLayers=[],layerSliderStart=null;
const layerLabels={title:'Judul acara',name:'Nama utama',recipient:'Penerima',intro:'Pembuka',day:'Angka tanggal',date:'Tanggal acara',time:'Waktu',agenda:'Agenda',venue:'Nama tempat',address:'Alamat lengkap',closing:'Penutup',host:'Pengundang',rsvp:'RSVP / kontak'};
const defaultLayer={dx:0,dy:0,align:'auto',line:100,paragraph:0,word:0,letter:0};
const layerStyle=key=>({...defaultLayer,...state.layers[key]});
const layerStateCopy=()=>JSON.stringify(state.layers);
function saveLayerHistory(before){if(before===layerStateCopy())return;undoLayers.push(before);if(undoLayers.length>80)undoLayers.shift();redoLayers=[];syncLayerHistory()}
function syncLayerHistory(){$('layerUndo').disabled=!undoLayers.length;$('layerRedo').disabled=!redoLayers.length}
function resetLayerSession(){state.layers={};layerSelection=null;dragLayer=null;undoLayers=[];redoLayers=[];layerSliderStart=null;previewFrame=null;layerHits=[];if($('layerUndo')){syncLayerHistory();updateLayerOutline()}}
function restoreLayerHistory(from,to){if(!from.length)return;to.push(layerStateCopy());state.layers=JSON.parse(from.pop());syncLayerControls();scheduleLayerRender()}
function movedBox(cmd,H,style){const b=cmd.box;return {...b,x:clamp(b.x+style.dx*1000,0,1000-b.w),y:clamp(b.y+style.dy*H,0,H-b.h)}}
function formattedBlock(c,text,b,opt,sty,H){
 const align=sty.align==='auto'?opt.align||'center':sty.align;
 c.save();let fs=Math.min(opt.preferred,b.h*.91),rows,lh,gap,total;
 // Determine the original fitted font first; extra spacing expands the layer
 // rather than shrinking the typography when the slider moves.
 while(true){font(c,fs,'400',opt.family);const lines=wrapLines(c,text,b.w);if(lines.length*fs*(opt.spacing||1.17)<=b.h||fs<=(opt.min||13))break;fs-=1.25}
 fs=Math.max(8,fs);
 const ratio=(opt.spacing||1.17)*sty.line/100;
 let nativeLetter='letterSpacing' in c,nativeWord='wordSpacing' in c;
 function setup(){font(c,fs,'400',opt.family);if(nativeLetter)c.letterSpacing=(fs*sty.letter/100)+'px';if(nativeWord)c.wordSpacing=(fs*sty.word/100)+'px'}
 // The fallback accounts for custom tracking even on older browser engines.
 function pieces(str){return Array.from(str)}
 function widthOf(str){let n=c.measureText(str).width;if(!nativeLetter)n+=Math.max(0,pieces(str).length-1)*fs*sty.letter/100;if(!nativeWord)n+=(str.match(/ /g)||[]).length*fs*sty.word/100;return n}
 function wrap(){
   let result=[];const paras=String(text).split(/\r?\n/);
   for(let p=0;p<paras.length;p++){let row='',lines=[];for(const word of paras[p].trim().split(/[ \t]+/).filter(Boolean)){let candidate=row?row+' '+word:word;if(row&&widthOf(candidate)>b.w){lines.push(row);row=word}else row=candidate}lines.push(row);lines.forEach((line,i)=>result.push({line,p,last:i===lines.length-1}))}
   return result;
 }
 do{setup();rows=wrap();lh=fs*ratio;gap=fs*sty.paragraph/100;total=rows.length*lh+Math.max(0,rows[rows.length-1].p)*gap;if(total<=H||fs<=8)break;fs=Math.max(8,fs-1)}while(true);
 // Fit within the page's text box without clipping. Long, unbroken words scale horizontally.
 const fit=Math.min(1,H/Math.max(1,total));lh*=fit;gap*=fit;total*=fit;
 b.h=Math.min(H,Math.max(b.h,total));b.y=clamp(b.y,0,H-b.h);
 c.fillStyle=opt.color;c.textBaseline='middle';c.textAlign='left';
 let y=b.y+(b.h-total)/2+lh/2,prev=0;
 function drawLine(str,x,y,max,extra=0){
   if(nativeLetter&&nativeWord&&extra===0){c.fillText(str,x,y,max);return}
   const totalW=widthOf(str)+(str.match(/ /g)||[]).length*extra;
   c.save();c.translate(x,y);if(totalW>max)c.scale(max/totalW,1);
   if(extra&&nativeWord){c.wordSpacing=(fs*sty.word/100+extra)+'px';c.fillText(str,0,0)}
   else if(nativeLetter&&nativeWord)c.fillText(str,0,0);
   else{let cursor=0;const chars=pieces(str);if(nativeLetter)c.letterSpacing='0px';if(nativeWord)c.wordSpacing='0px';for(let i=0;i<chars.length;i++){const ch=chars[i];c.fillText(ch,cursor,0);cursor+=c.measureText(ch).width+(i<chars.length-1?fs*sty.letter/100:0)+(ch===' '?fs*sty.word/100+extra:0)}}
   c.restore();
 }
 rows.forEach(r=>{if(r.p!==prev)y+=gap*(r.p-prev);prev=r.p;const w=Math.min(b.w,widthOf(r.line)),spaces=(r.line.match(/ /g)||[]).length;const justify=align==='justify'&&!r.last&&spaces>0;
 let x=align==='right'?b.x+b.w-w:align==='center'?b.x+(b.w-w)/2:b.x;
 drawLine(r.line,x,y,b.w,justify?Math.max(0,(b.w-w)/spaces):0);y+=lh});
 c.restore();
}
function drawLayerCommands(c,commands,H,collect=false){
 const hits=[];for(const cmd of commands){
   const sty=layerStyle(cmd.key),b=movedBox(cmd,H,sty);
   if(sty.align==='auto'&&sty.line===100&&!sty.paragraph&&!sty.word&&!sty.letter&&!cmd.text.includes('\n'))legacyBlockText(c,cmd.text,b,cmd.opt);
   else formattedBlock(c,cmd.text,b,cmd.opt,sty,H);
   if(collect)hits.push({key:cmd.key,...b,base:cmd.box});
 }if(collect)layerHits=hits;
}
function drawInvitation(canvas,d,data,opt={},pixels){
 if(opt!==state){drawInvitationBase(canvas,d,data,opt,pixels);return}
 const commands=[];activeLayers=commands;
 try{drawInvitationBase(canvas,d,data,opt,pixels)}finally{activeLayers=null}
 const H=canvas.height/canvas.width*1000,c=canvas.getContext('2d');
 if(canvas===$('preview')){
   const bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;bg.getContext('2d').drawImage(canvas,0,0);
   previewFrame={background:bg,commands,H};
 }
 drawLayerCommands(c,commands,H,canvas===$('preview'));
}
function redrawLayers(){const cv=$('preview'),f=previewFrame;if(!f||renderPending){scheduleRender();return}
 const c=cv.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(f.background,0,0);c.restore();
 drawLayerCommands(c,f.commands,f.H,true);updateLayerOutline();
}
function scheduleLayerRender(){if(layerRAF)return;layerRAF=requestAnimationFrame(()=>{layerRAF=0;redrawLayers()})}
function selectLayer(key){layerSelection=key;syncLayerControls();updateLayerOutline()}
function syncLayerControls(){
 const sel=$('layerSelect');const keys=[...new Set(layerHits.map(x=>x.key))];
 if(!keys.includes(layerSelection))layerSelection=null;
 const sig=keys.join('|');if(sel.dataset.sig!==sig){sel.replaceChildren(new Option('Pilih elemen teks…',''));keys.forEach(key=>sel.add(new Option(layerLabels[key]||key,key)));sel.dataset.sig=sig}
 sel.value=layerSelection||'';const disabled=!layerSelection,sty=layerStyle(layerSelection),cmd=previewFrame?.commands.find(c=>c.key===layerSelection);
 $('layerSelected').textContent=layerSelection?(layerLabels[layerSelection]||layerSelection):'Belum ada elemen dipilih';
 $('layerTools').disabled=disabled;
 for(const key of ['line','paragraph','word','letter']){$('layer-'+key).value=sty[key];$('layerValue-'+key).textContent=sty[key]+(key==='line'?'%':'% em')}
 for(const b of q('[data-align]')){const checked=b.dataset.align===sty.align;b.setAttribute('aria-pressed',String(checked));b.classList.toggle('active',checked)}
 $('layerEffective').textContent=cmd?'Perataan desain: '+({left:'kiri',right:'kanan',center:'tengah',justify:'kanan-kiri'}[cmd.opt.align]||'tengah'):'Pilih teks di kanvas atau dari daftar.';
 syncLayerHistory();$('layerResetAll').disabled=!Object.keys(state.layers).length;
}
function canvasCoords(ev){const r=$('preview').getBoundingClientRect(),H=previewFrame?.H||1414;return {x:(ev.clientX-r.left)/r.width*1000,y:(ev.clientY-r.top)/r.height*H}}
function findLayer(p){return [...layerHits].reverse().find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)}
function updateLayerOutline(){
 const cv=$('preview'),well=$('layerWell'),outline=$('layerOutline');if(!cv||!well||!outline)return;
 const b=layerHits.find(x=>x.key===layerSelection),r=cv.getBoundingClientRect(),wr=well.getBoundingClientRect(),H=previewFrame?.H||1414;
 if(!b||!r.width){outline.hidden=true;return}outline.hidden=false;
 Object.assign(outline.style,{left:(r.left-wr.left-well.clientLeft+b.x/1000*r.width)+'px',top:(r.top-wr.top-well.clientTop+b.y/H*r.height)+'px',width:b.w/1000*r.width+'px',height:b.h/H*r.height+'px'});
 $('layerTag').textContent=layerLabels[b.key]||b.key;
}
function setGuide(id,on,coord){const el=$(id);el.hidden=!on;if(!on)return;const r=$('preview').getBoundingClientRect(),wr=$('layerWell').getBoundingClientRect();if(id==='guideV')Object.assign(el.style,{left:(r.left-wr.left-$('layerWell').clientLeft+coord*r.width)+'px',top:(r.top-wr.top-$('layerWell').clientTop)+'px',height:r.height+'px'});else Object.assign(el.style,{left:(r.left-wr.left-$('layerWell').clientLeft)+'px',top:(r.top-wr.top-$('layerWell').clientTop+coord*r.height)+'px',width:r.width+'px'})}
function placeLayer(key,x,y,snap=false){
 const cmd=previewFrame?.commands.find(c=>c.key===key);if(!cmd)return;
 const H=previewFrame.H,b=cmd.box,visual=layerHits.find(x=>x.key===key)||b;
 let gx=false,gy=false;if(snap){if(Math.abs(x+b.w/2-500)<13){x=500-b.w/2;gx=true}if(Math.abs(y+visual.h/2-H/2)<13){y=H/2-visual.h/2;gy=true}}
 setGuide('guideV',gx,.5);setGuide('guideH',gy,.5);
 x=clamp(x,0,1000-b.w);y=clamp(y,0,H-visual.h);
 state.layers[key]={...layerStyle(key),dx:(x-b.x)/1000,dy:(y-b.y)/H};scheduleLayerRender();
}
function initLayerEditor(){
 const cv=$('preview');$('layerSelect').onchange=e=>selectLayer(e.target.value||null);
 for(const b of q('[data-align]'))b.onclick=()=>{if(!layerSelection)return;const before=layerStateCopy();state.layers[layerSelection]={...layerStyle(layerSelection),align:b.dataset.align};saveLayerHistory(before);syncLayerControls();scheduleLayerRender()};
 for(const key of ['line','paragraph','word','letter']){const input=$('layer-'+key);input.addEventListener('input',()=>{if(!layerSelection)return;if(layerSliderStart===null)layerSliderStart=layerStateCopy();state.layers[layerSelection]={...layerStyle(layerSelection),[key]:Number(input.value)};$('layerValue-'+key).textContent=input.value+(key==='line'?'%':'% em');scheduleLayerRender()});input.addEventListener('change',()=>{if(layerSliderStart!==null){saveLayerHistory(layerSliderStart);layerSliderStart=null}syncLayerControls()})}
 $('layerUndo').onclick=()=>restoreLayerHistory(undoLayers,redoLayers);$('layerRedo').onclick=()=>restoreLayerHistory(redoLayers,undoLayers);
 $('layerReset').onclick=()=>{if(!layerSelection)return;const before=layerStateCopy();delete state.layers[layerSelection];saveLayerHistory(before);syncLayerControls();scheduleLayerRender()};
 $('layerResetAll').onclick=()=>{const before=layerStateCopy();state.layers={};saveLayerHistory(before);syncLayerControls();scheduleLayerRender()};
 cv.addEventListener('pointerdown',e=>{if(e.button!==0||!previewFrame||state.busy)return;const p=canvasCoords(e),hit=findLayer(p);selectLayer(hit?.key||null);if(!hit)return;e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);dragLayer={id:e.pointerId,key:hit.key,p,x:hit.x,y:hit.y,before:layerStateCopy(),moved:false};cv.classList.add('dragging')});
 cv.addEventListener('pointermove',e=>{const p=canvasCoords(e);if(!dragLayer){cv.style.cursor=findLayer(p)?'grab':'default';return}if(e.pointerId!==dragLayer.id)return;const d=dragLayer;if(!d.moved&&Math.hypot(p.x-d.p.x,p.y-d.p.y)<3)return;d.moved=true;placeLayer(d.key,d.x+p.x-d.p.x,d.y+p.y-d.p.y,!e.altKey)});
 const finish=e=>{if(!dragLayer||e.pointerId!==dragLayer.id)return;const d=dragLayer;dragLayer=null;cv.classList.remove('dragging');setGuide('guideV',false,0);setGuide('guideH',false,0);saveLayerHistory(d.before);syncLayerControls();if(cv.hasPointerCapture(e.pointerId))cv.releasePointerCapture(e.pointerId)};
 cv.addEventListener('pointerup',finish);cv.addEventListener('pointercancel',finish);cv.addEventListener('lostpointercapture',finish);
 cv.addEventListener('keydown',e=>{if(e.key==='Escape'){selectLayer(null);return}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?restoreLayerHistory(redoLayers,undoLayers):restoreLayerHistory(undoLayers,redoLayers);return}const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||!layerSelection)return;e.preventDefault();const hit=layerHits.find(x=>x.key===layerSelection);if(!hit)return;const before=layerStateCopy(),k=e.shiftKey?10:2;placeLayer(hit.key,hit.x+d[0]*k,hit.y+d[1]*k);saveLayerHistory(before);syncLayerControls()});
 new ResizeObserver(updateLayerOutline).observe(cv);window.addEventListener('resize',updateLayerOutline);
 syncLayerControls();
}
function bestText(hex){const h=hex.replace('#','');let r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (.299*r+.587*g+.114*b)>145?'#252626':'#fffdf8'}
function thumbData(d){const x=C.defaults(cat(d.category));return x}
function drawHero(){const picks=['aqiqah-51','birthday-51','wedding-51'];['heroOne','heroTwo','heroThree'].forEach((id,i)=>{const d=tBy(picks[i]);drawInvitation($(id),d,thumbData(d),{colors:d.colors,decor:true},{w:450,h:636});requestDesign(d).then(()=>drawInvitation($(id),d,thumbData(d),{colors:d.colors,decor:true},{w:450,h:636})).catch(()=>{})})}
function scheduleRender(){if(renderPending)return;renderPending=true;requestAnimationFrame(()=>{renderPending=false;renderPreview()})}
function renderPreview(){const s=C.sizes[state.size],k=Math.min(1,780/s.w,1020/s.h);drawInvitation($('preview'),state.template,state.data,state,{w:Math.round(s.w*k),h:Math.round(s.h*k)});syncLayerControls();updateLayerOutline();$('sizeLabel').textContent=s.label+' · '+s.w+' × '+s.h+' px';const v=validate();$('validationLabel').textContent=v?'Lengkapi: '+v:'Siap diekspor';$('validationLabel').style.color=v?'#ad4e76':'#56846b';$('downloadPNG').disabled=!!v||state.busy||!fontReady;$('downloadPDF').disabled=!!v||state.busy||!fontReady;$('print').disabled=!!v||state.busy||!fontReady}
function validate(){if(!state.data.name.trim())return 'nama / judul';if(!state.data.date)return 'tanggal';if(!state.data.time)return 'waktu';if(!state.data.venue.trim())return 'lokasi';return ''}
const fields=[
 ['title','Judul undangan','text',90,true],['name','Nama','text',100,true],['recipient','Ditujukan kepada','text',100,true],
 ['intro','Kalimat pembuka','textarea',340,true],['agenda','Agenda','text',90,true],['date','Tanggal acara','date',0,false],['time','Mulai','time',0,false],['until','Selesai (opsional)','time',0,false],['venue','Nama tempat','text',100,false],['address','Alamat lengkap','textarea',230,true],['closing','Kalimat penutup','textarea',190,true],['host','Pengundang / penyelenggara','text',110,true],['rsvp','RSVP / kontak (opsional)','text',80,true]
];
function formBuild(){const root=$('formFields'),c=cat(state.template.category);root.replaceChildren();for(let [key,label,type,max,full] of fields){if(key==='name')label=c.nameLabel;if(key==='agenda')label=c.agendaLabel;const wrap=document.createElement('div');wrap.className='field'+(full?' full':'');const la=document.createElement('label');la.htmlFor='f-'+key;la.textContent=label;const input=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.id='f-'+key;input.name=key;if(max)input.maxLength=max;input.value=state.data[key]||'';if(['title','name','date','time','venue'].includes(key))input.required=true;input.addEventListener('input',()=>{state.data[key]=input.value;scheduleRender()});wrap.append(la,input);root.append(wrap)}}
const colorNames=['Latar utama','Gradasi','Teks','Aksen'];function colorBuild(){const r=$('swatches');r.replaceChildren();state.colors.forEach((color,i)=>{const w=document.createElement('div');w.className='swatch';const l=document.createElement('label');l.textContent=colorNames[i];l.htmlFor='color-'+i;const x=document.createElement('input');x.type='color';x.id='color-'+i;x.value=color;x.oninput=()=>{state.colors[i]=x.value;scheduleRender()};w.append(l,x);r.append(w)})}
function configSync(){colorBuild();$('fontPicker').value=state.font;$('bodyFontPicker').value=state.bodyFont;$('titleFontPicker').value=state.titleFont;syncFontSizes();loadEditorFonts();$('sizePicker').value=state.size;$('showDecor').checked=state.decor;$('artOpacity').value=state.artOpacity;$('artOpacityValue').textContent=state.artOpacity+'%';$('photoHint').textContent='Slot foto: '+(state.template.couture?'area artwork Couture (posisi tetap)':state.template.occasion!=null?'area ilustrasi desain (posisi tetap)':state.template.photocentric?'panorama foto atas':'atas · '+state.template.photoShape)+'. Area teks menyesuaikan saat foto ditambahkan.';$('removePhoto').disabled=!state.photo;$('photoZoom').value=state.zoom;$('photoX').value=state.px;$('photoY').value=state.py;$('zoomValue').textContent=state.zoom+'%';$('chosenTemplate').textContent=cat(state.template.category).name+' · '+state.template.name}
function selectTemplate(d){const old=state.template.category;if(old!==d.category){state.drafts.set(old,{...state.data});state.data={...(state.drafts.get(d.category)||C.defaults(cat(d.category)))};state.photo=null;state.zoom=100;state.px=50;state.py=50;}state.template=d;resetLayerSession();if(old!==d.category)formBuild();state.colors=[...d.colors];state.font=d.font;state.bodyFont=d.bodyFont;state.titleFont=d.titleFont||d.bodyFont;state.fontSizes={title:100,name:100,body:100,detail:100};state.artOpacity=100;configSync();scheduleRender();q('.templateCard').forEach(el=>el.classList.toggle('selected',el.dataset.id===d.id));document.getElementById('studio').scrollIntoView({behavior:'smooth'});announce('Template dipilih: '+d.name)}
function tabBuild(){const root=$('categoryTabs'),oldScroll=root.scrollLeft;root.replaceChildren();for(const item of [{id:'all',name:'Semua',icon:'✦',count:C.catalog.length},...C.categories.map(c=>({...c,count:C.catalog.filter(d=>d.category===c.id).length}))]){const b=document.createElement('button');b.className='tab';b.type='button';b.dataset.category=item.id;b.setAttribute('aria-pressed',String(state.category===item.id));b.textContent=item.icon+' '+item.name+' ';const n=document.createElement('b');n.textContent=item.count;b.append(n);b.onclick=()=>{state.category=item.id;state.page=1;tabBuild();renderGrid()};root.append(b)}root.scrollLeft=oldScroll;}
function filtered(){let l=C.catalog.filter(d=>(state.category==='all'||d.category===state.category)&&(state.style==='all'||state.style===d.style)&&(state.collection==='all'||(state.collection==='couture'?d.couture:!d.couture))&&(!state.search||[d.name,d.chapter,d.style,cat(d.category).name,d.palette,d.layoutName].join(' ').toLowerCase().includes(state.search.toLowerCase())));if(state.sort==='newest')l.sort((a,b)=>Number(!!b.couture)-Number(!!a.couture)||a.ordinal-b.ordinal||cat(a.category).index-cat(b.category).index);else if(state.sort==='az')l.sort((a,b)=>a.name.localeCompare(b.name,'id'));else if(state.sort==='za')l.sort((a,b)=>b.name.localeCompare(a.name,'id'));else if(state.category==='all')l.sort((a,b)=>a.ordinal-b.ordinal||cat(a.category).index-cat(b.category).index);return l}
function renderGrid(){const list=filtered(),total=Math.max(1,Math.ceil(list.length/pageSize));state.page=clamp(state.page,1,total);const items=list.slice((state.page-1)*pageSize,state.page*pageSize),root=$('templateGrid');root.replaceChildren();$('resultCount').textContent=list.length?(1+(state.page-1)*pageSize)+'–'+Math.min(state.page*pageSize,list.length)+' dari '+list.length+' desain':'Tidak ada hasil';$('pageLabel').textContent='Halaman '+state.page+' / '+total;$('prevPage').disabled=state.page<=1;$('nextPage').disabled=state.page>=total;if(!items.length){const e=document.createElement('p');e.className='empty';e.textContent='Tidak ada template yang cocok. Coba kata kunci atau filter lain.';root.append(e);return}
 for(const d of items){const card=document.createElement('article');card.className='templateCard'+(state.template.id===d.id?' selected':'');card.dataset.id=d.id;const th=document.createElement('div');th.className='thumb';th.style.setProperty('--p1',d.colors[0]);th.style.setProperty('--p2',d.colors[1]);const canv=document.createElement('canvas');canv.setAttribute('aria-label','Pratinjau '+d.name+' '+cat(d.category).name);th.append(canv);drawInvitation(canv,d,thumbData(d),{colors:d.colors,decor:true},{w:270,h:382});requestDesign(d).then(()=>{if(canv.isConnected)drawInvitation(canv,d,thumbData(d),{colors:d.colors,decor:true},{w:270,h:382})}).catch(()=>{});const tag=document.createElement('span');tag.className='cardTag';tag.textContent=(d.couture?'✧ Baru · ':'')+cat(d.category).name;th.append(tag);const inner=document.createElement('div');inner.className='cardContent';const chapter=document.createElement('small');chapter.textContent=d.chapter+' • '+d.style;const h=document.createElement('h3');h.textContent=d.name;const meta=document.createElement('div');meta.className='cardMeta';const m=document.createElement('span');m.textContent=d.palette;const k=document.createElement('span');k.textContent='✧ '+d.layoutName;meta.append(m,k);const b=document.createElement('button');b.className='btn small full';b.textContent='Pilih desain ↗';b.setAttribute('aria-label','Pilih '+d.name+' '+cat(d.category).name);b.onclick=()=>selectTemplate(d);inner.append(chapter,h,meta,b);card.append(th,inner);root.append(card)}}
function setCategory(id){state.category=id;state.page=1;tabBuild();renderGrid()}
let searchTimer;$('search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.search=$('search').value.trim();state.page=1;renderGrid()},120)});
$('collectionFilter').onchange=()=>{state.collection=$('collectionFilter').value;state.page=1;renderGrid()};$('styleFilter').onchange=()=>{state.style=$('styleFilter').value;state.page=1;renderGrid()};$('sortFilter').onchange=()=>{state.sort=$('sortFilter').value;state.page=1;renderGrid()};$('filterReset').onclick=()=>{clearTimeout(searchTimer);state.category='all';state.style='all';state.collection='all';$('collectionFilter').value='all';state.search='';state.sort='featured';state.page=1;$('search').value='';$('styleFilter').value='all';$('sortFilter').value='featured';tabBuild();renderGrid()};
$('prevPage').onclick=()=>{state.page--;renderGrid();$('templateGrid').scrollIntoView({block:'start',behavior:'smooth'})};$('nextPage').onclick=()=>{state.page++;renderGrid();$('templateGrid').scrollIntoView({block:'start',behavior:'smooth'})};
q('[data-category-link]').forEach(el=>el.onclick=()=>setCategory(el.dataset.categoryLink));
$('resetColors').onclick=()=>{state.colors=[...state.template.colors];state.font=state.template.font;state.bodyFont=state.template.bodyFont;state.titleFont=state.template.titleFont||state.template.bodyFont;state.fontSizes={title:100,name:100,body:100,detail:100};state.artOpacity=100;configSync();scheduleRender();announce('Palet asli dipulihkan')};const fontControls=[['fontPicker','font'],['bodyFontPicker','bodyFont'],['titleFontPicker','titleFont']];
function syncFontSizes(){for(const key of ['title','name','body','detail']){$('fontSize-'+key).value=state.fontSizes[key];$('fontValue-'+key).textContent=state.fontSizes[key]+'%'}}
let fontRequest=0,fontReady=true;
async function loadEditorFonts(){let n=++fontRequest;fontReady=false;$('fontStatus').textContent='Memuat desain & font…';scheduleRender();try{await requestDesign(state.template,state);if(n!==fontRequest)return;fontReady=true;$('fontStatus').textContent='Desain & font siap · tersimpan lokal';scheduleRender()}catch(e){if(n!==fontRequest)return;$('fontStatus').textContent='Desain atau font tidak dapat dimuat. Coba template lain.';fontReady=false;scheduleRender()}}
function populateFonts(){for(const [id,key] of fontControls){const sel=$(id);sel.replaceChildren();for(const group of [...new Set(FONT_ROWS.map(f=>f.group))]){const optGroup=document.createElement('optgroup');optGroup.label=group;for(const f of FONT_ROWS.filter(f=>f.group===group)){const o=document.createElement('option');o.value=f.id;o.textContent=f.label;optGroup.append(o)}sel.append(optGroup)}sel.onchange=()=>{state[key]=sel.value;loadEditorFonts()}}for(const key of ['title','name','body','detail']){$('fontSize-'+key).oninput=()=>{state.fontSizes[key]=Number($('fontSize-'+key).value);syncFontSizes();scheduleRender()}}$('resetTypography').onclick=()=>{state.font=state.template.font;state.titleFont=state.template.titleFont||state.template.bodyFont;state.bodyFont=state.template.bodyFont;state.fontSizes={title:100,name:100,body:100,detail:100};state.artOpacity=100;configSync();scheduleRender()}}
$('sizePicker').onchange=()=>{state.size=$('sizePicker').value;scheduleRender()};$('artOpacity').oninput=()=>{state.artOpacity=Number($('artOpacity').value);$('artOpacityValue').textContent=state.artOpacity+'%';scheduleRender()};$('showDecor').onchange=()=>{state.decor=$('showDecor').checked;scheduleRender()};$('resetForm').onclick=()=>{state.data=C.defaults(cat(state.template.category));formBuild();scheduleRender();announce('Isian contoh dipulihkan')};$('chooseOther').onclick=()=>$('templates').scrollIntoView({behavior:'smooth'});
$('photoUpload').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>20*1024*1024)throw Error('Pilih PNG, JPG, atau WebP maksimal 20 MB.');const url=URL.createObjectURL(f);try{const im=new Image();im.src=url;await im.decode();const cv=document.createElement('canvas'),k=Math.min(1,2600/Math.max(im.naturalWidth,im.naturalHeight));cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);state.photo=cv;state.zoom=100;state.px=50;state.py=50;configSync();scheduleRender();announce('Foto ditambahkan ke slot desain.')}finally{URL.revokeObjectURL(url)}}catch(err){announce(err.message||'Foto tidak bisa dibuka.')}finally{e.target.value=''}};
$('removePhoto').onclick=()=>{state.photo=null;state.zoom=100;state.px=50;state.py=50;configSync();scheduleRender()};[['photoZoom','zoom'],['photoX','px'],['photoY','py']].forEach(([id,key])=>{$(id).oninput=()=>{state[key]=Number($(id).value);$('zoomValue').textContent=state.zoom+'%';scheduleRender()}});
function exportCanvas(){const c=document.createElement('canvas');drawInvitation(c,state.template,state.data,state,C.sizes[state.size]);return c}
function pngBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Gagal membuat PNG')),'image/png'))}
function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}
function filename(ext){const name=state.data.name.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'Undangan';return 'RonaInvite-'+name+'-'+state.size+'.'+ext}
const enc=new TextEncoder(),asBytes=s=>enc.encode(s);
async function pdfBlob(canvas,mm){let data,filter;try{if(typeof CompressionStream==='undefined')throw Error('CompressionStream unavailable');const raw=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,rgb=new Uint8Array(canvas.width*canvas.height*3);for(let i=0,j=0;i<raw.length;i+=4){rgb[j++]=raw[i];rgb[j++]=raw[i+1];rgb[j++]=raw[i+2]}const stream=new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));data=new Uint8Array(await new Response(stream).arrayBuffer());filter='/FlateDecode'}catch(e){const jpeg=await new Promise((res,rej)=>canvas.toBlob(x=>x?res(x):rej(Error('PDF export gagal')),'image/jpeg',.98));data=new Uint8Array(await jpeg.arrayBuffer());filter='/DCTDecode'}
 const [w,h]=mm.map(x=>+(x*72/25.4).toFixed(3)),chunks=[],offsets=[0];let len=0;const add=x=>{const b=typeof x==='string'?asBytes(x):x;chunks.push(b);len+=b.length};const object=(id,body)=>{offsets[id]=len;add(id+' 0 obj\n');add(body);add('\nendobj\n')};
 add('%PDF-1.4\n%RonaInvite\n');object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');offsets[4]=len;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter '+filter+' /Length '+data.length+' >>\nstream\n');add(data);add('\nendstream\nendobj\n');const content='q\n'+w+' 0 0 '+h+' 0 0 cm\n/Im0 Do\nQ\n';offsets[5]=len;add('5 0 obj\n<< /Length '+asBytes(content).length+' >>\nstream\n'+content+'endstream\nendobj\n');const xref=len;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'})}
const yieldPaint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
async function exporting(kind){if(state.busy||validate()||!fontReady)return;state.busy=true;$('busyTitle').textContent='Menyiapkan '+kind;$('busyText').textContent='Menggambar undangan pada resolusi asli…';const d=$('busyDialog');d.showModal();document.documentElement.classList.add('locked');try{await requestDesign(state.template,state);await yieldPaint();const canvas=exportCanvas();$('busyText').textContent='Menyusun file siap unduh…';await yieldPaint();const blob=kind==='PDF'?await pdfBlob(canvas,C.sizes[state.size].mm):await pngBlob(canvas);saveBlob(blob,filename(kind.toLowerCase()));announce(kind+' berhasil dibuat.')}catch(e){announce(e.message||'File gagal dibuat. Coba ulang.')}finally{state.busy=false;d.close();document.documentElement.classList.remove('locked');renderPreview()}}
$('downloadPNG').onclick=()=>exporting('PNG');$('downloadPDF').onclick=()=>exporting('PDF');$('busyDialog').addEventListener('cancel',e=>e.preventDefault());
$('print').onclick=async()=>{if(validate()||state.busy||!fontReady)return;const win=window.open('','_blank');if(!win){announce('Izinkan popup untuk membuka dialog cetak.');return}try{await requestDesign(state.template,state);const c=exportCanvas(),b=await pngBlob(c),u=URL.createObjectURL(b),[w,h]=C.sizes[state.size].mm;const doc=win.document;doc.title='Cetak undangan RonaInvite';const style=doc.createElement('style');style.textContent='@page{size:'+w+'mm '+h+'mm;margin:0}html,body{margin:0;padding:0}img{display:block;width:'+w+'mm;height:'+h+'mm;object-fit:contain;print-color-adjust:exact}';doc.head.append(style);const im=doc.createElement('img');im.alt='Undangan siap cetak';doc.body.append(im);im.onload=()=>{win.focus();win.print();setTimeout(()=>URL.revokeObjectURL(u),60000)};im.src=u}catch(e){win.close();announce('Cetak gagal. Unduh PDF sebagai alternatif.')}};
$('menuBtn').onclick=()=>{const v=$('navLinks').classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',String(v))};q('.navlinks a').forEach(a=>a.onclick=()=>{$('navLinks').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')});

function renderInspirationV6(){const root=$('visualStories');if(!root)return;const examples=[
 ['babyshower-01','Storybook','Ilustrasi buku cerita','Cerita si kecil dalam warna lembut dan ilustrasi yang penuh detail.','#e9d5bd','#cbdfea'],
 ['grandopening-23','Split editorial','Panggung yang berani','Kontras warna dan komposisi asimetris untuk pembukaan istimewa.','#e8a7a0','#a7b9db'],
 ['bridalshower-05','Art gallery','Medali romantis','Fotografi bunga, aksen mutiara dan komposisi melengkung.','#e0b4bf','#f5ddc7'],
 ['pengajian-37','Fine art','Ornamen Islami','Arsitektur, motif geometris, dan tipografi serif yang anggun.','#a4c7b5','#e8d3a7'],
 ['seminar-28','Bold editorial','Poster kreatif','Huruf display dan bentuk geometris yang memeriahkan acara profesional.','#c9c0fa','#a9d9ec'],
 ['farewell-10','Collage','Kenangan perjalanan','Kolase artistik dan warna hangat untuk sebuah perpisahan.','#ebc9b2','#c1d7d8']
 ];for(const [id,tag,title,desc,a,b] of examples){const d=C.catalog.find(t=>t.id===id)||C.catalog.find(t=>t.occasion===9&&t.ordinal===10);if(!d)continue;let card=document.createElement('article');card.className='visual-story';let stage=document.createElement('div');stage.className='visual-stage';stage.style.setProperty('--story1',a);stage.style.setProperty('--story2',b);let cn=document.createElement('canvas');cn.setAttribute('aria-label','Contoh '+title);stage.append(cn);let cap=document.createElement('div');cap.className='visual-caption';let sm=document.createElement('small');sm.textContent=tag;let h=document.createElement('h3');h.textContent=title;let p=document.createElement('p');p.textContent=desc;let btn=document.createElement('button');btn.className='btn small';btn.textContent='Gunakan desain ini ↗';btn.onclick=()=>selectTemplate(d);cap.append(sm,h,p,btn);card.append(stage,cap);root.append(card);const draw=()=>drawInvitation(cn,d,thumbData(d),{colors:d.colors,decor:true},{w:300,h:425});draw();requestDesign(d).then(draw).catch(()=>{})}}

let scrollTick=false;function scrollUI(){if(scrollTick)return;scrollTick=true;requestAnimationFrame(()=>{scrollTick=false;const max=document.documentElement.scrollHeight-innerHeight,p=max>0?scrollY/max:0;$('scrollProgress').style.transform='scaleX('+clamp(p,0,1)+')';let selected='home';for(const id of ['home','templates','studio','features','advantages','how','faq'])if($(id).getBoundingClientRect().top<150)selected=id;q('.navlinks a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+selected))})}window.addEventListener('scroll',scrollUI,{passive:true});window.addEventListener('resize',scrollUI,{passive:true});
for(const style of [...new Set(C.catalog.map(t=>t.style))].sort()){const o=document.createElement('option');o.value=style;o.textContent=style;$('styleFilter').append(o)}for(const [k,s] of Object.entries(C.sizes)){const o=document.createElement('option');o.value=k;o.textContent=s.label;$('sizePicker').append(o)}
$('statCount').textContent=C.catalog.length.toLocaleString('id-ID');tabBuild();formBuild();populateFonts();initLayerEditor();configSync();drawHero();renderGrid();renderPreview();renderInspirationV6();scrollUI();window.RONA_BOOTED=true;
})();
