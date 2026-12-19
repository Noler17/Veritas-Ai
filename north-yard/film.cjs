const {createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas'),fs=require('fs')
for(let f of ['Inter','JetBrainsMono'])GlobalFonts.registerFromPath(f+'.ttf',f)
const W=1920,H=1080,C=createCanvas(W,H),c=C.getContext('2d'),bg=createCanvas(W,H),b=bg.getContext('2d')
const white='#f3f7ff',mint='#57f7c6',red='#ff7279',dim='#a5b4c8',panel='#121d29'
let g=b.createRadialGradient(1020,180,10,940,360,1160);g.addColorStop(0,'#1c3040');g.addColorStop(1,'#04070e');b.fillStyle=g;b.fillRect(0,0,W,H)
for(let i=0;i<=40;i++){b.fillStyle=i%4?'#ffffff07':'#ffffff0e';b.fillRect(i*48,0,1,H);b.fillRect(0,i*48,W,1)}
const sub=fs.readFileSync('lines.txt','utf8').trim().split(/\r?\n/).map(a=>[+a.split(' ')[0],a.slice(a.indexOf(' ')+1)])
function tc(v){return new Date(Math.round(v*1000)).toISOString().slice(11,23).replace('.',',')}
fs.writeFileSync('subtitles_en.srt',sub.map(([a,s],i)=>[i+1,tc(a)+' --> '+tc(sub[i+1]?.[0]||82.1),s,''].join('\n')).join('\n'))
let t
const clamp=a=>Math.min(1,Math.max(0,a)),ease=a=>1-(1-clamp(a))**3,at=(a,d=.45)=>ease((t-a)/d)
function box(x,y,w,h,col=panel,border='#ffffff24',r=24){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();c.strokeStyle=border;c.lineWidth=2;c.stroke()}
function txt(s,x,y,size,col=white,align='center',font='Inter',weight=500){c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
function mono(s,x,y,col=dim){txt(s,x,y,27,col,'center','JetBrainsMono')}
function stroke(d,color,w=4,p=1){c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=w;c.setLineDash([2600*p,3000]);c.stroke(new Path2D(d));c.restore()}
function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=color;c.fill()}
function spawn(a,x,y,fn){if(t<a)return;let u=clamp((t-a)/.34),s=1+.2*(2.3*(u-1)**3+1.3*(u-1)**2);c.save();c.globalAlpha*=ease(u);c.translate(x,y+42*(1-ease(u)));c.scale(s,s);fn();c.restore()}
const roles=['Gate attendant','Driver','Loader'],quotes=['The yard bell rang before the blue van left.','The blue van left before the lights went out.','The lights went out before the yard bell rang.']
function row(i,a,y,active=true){spawn(a,960,y,()=>{box(-735,-73,1470,146,active?'#192938':panel,active?mint:'#ffffff24');mono('S'+(i+1),-650,0,active?mint:dim);txt(roles[i],-550,-29,27,dim,'left');txt('“'+quotes[i]+'”',-550,20,41,white,'left')})}
function node(x,n,i,a,focus){spawn(a,x,420,()=>{box(-155,-105,310,210,panel,focus?mint:'#ffffff36');c.save();c.translate(-34,-78);stroke(['M16 44 Q21 39 21 26 Q21 4 34 4 Q48 4 48 26 Q48 38 54 44 Z M29 52 Q34 62 40 52','M3 45 V12 H41 V45 H23 M41 20 H54 L65 34 V45 H61 M42 45 H49 M10 45 A6 6 0 1 1 22 45 A6 6 0 1 1 10 45 M49 45 A6 6 0 1 1 61 45 A6 6 0 1 1 49 45','M34 4 V26 M20 13 A23 23 0 1 0 48 13'][i],focus?mint:dim);c.restore();txt(n,0,42,45)})}
function graph(){
let u=at(38.6,.76),conf=t>=23.15&&t<38.6, xs=[360-96*u,960-232*u,1560-368*u,1656],starts=[15.8,17.7,20.65,38.68]
txt(t<25?'North Yard':t<34?'One ring creates a loop':t<39.38?'What if the bell rang twice?':'One possible order',960,160,75)
for(let i=0;i<3;i++){
let a=[17,19.85,38.6][i],p=at(a,.7);if(!p)continue
let x=xs[i]+156,end=xs[i+1]-162,y=420,xx=x+(end-x)*p,color=conf?red:mint
stroke('M'+x+' 420 H'+xx+' l-13 -10 m13 10 l-13 10',color);mono('S'+(i+1),(x+end)/2,375,color)}
;['Bell','Blue van','Blackout','Bell 2'].forEach((n,i)=>node(xs[i],i===0&&u?'Bell 1':n,i%3,starts[i],i===3))
if(conf){stroke('M1560 530 V560 Q1560 635 1485 635 H435 Q360 635 360 560 V533 l-12 16 m12 -16 l12 16',red,5,at(23.15,2.2)*.564);if(t>24.4){box(907,603,106,64,'#311b29',red);mono('S3',960,635,red)}}
if(t<25.45)row(t<19.5?0:t<22.6?1:2,t<19.5?15.75:t<22.6?19.5:22.6,794)
else if(t<34)txt('Bell    →    Van    →    Blackout    →    Bell',960,786,49,red)
else if(t<38.65){box(674,730,572,106,mint,mint);txt('Test a second ring',960,782,45,'#062524');let v=at(36.65,1.77);c.save();c.translate(1460-277*v,900-109*v);c.fillStyle=white;let path=new Path2D('M0 0 L12 60 L24 45 L38 70 L49 64 L35 40 L56 38 Z');c.fill(path);c.strokeStyle='#001011';c.stroke(path);c.restore()}
else {mono('TEMPORARY SCENARIO',960,672,mint);txt('The original statements stay unchanged.',960,755,44)}
}
function scene(a){
if(a===0){txt('North Yard',960,177,94);roles.forEach((_,i)=>row(i,.08+i*.92,350+i*176,t<3.3&&Math.floor(t/.92)===i));if(t>5.55)txt('Can all three be true?',960,855,58,mint)}
if(a===8||a===71){let end=a===71;c.save();c.translate(960,end?310:420);let s=end?.65:1;c.scale(s,s);c.translate(-480,-92);c.fillStyle=mint;c.fill(new Path2D('M0 0H48L92 87L136 0H184L107 153H77Z M92 -12L116 12L92 36L68 12Z'));txt('Veritas AI',217,71,166,white,'left','Inter',600);c.restore()
if(end){txt(t<80.35?'What should we ask the witnesses?':'Did the bell ring twice?',960,528,t<80.35?75:109,white);txt('noler17.github.io/Veritas-Ai/',960,744,45,mint)}
else {txt('Timeline review',960,596,57,dim);mono('FOR07     /     NORTH YARD     /     FICTIONAL CASE',960,740);c.fillStyle='#08111e';c.fillRect(410+1100*at(8,1.1),212,Math.max(0,1110*(1-at(8,1.1))),340)}}
if(a===15.7)graph()
if(a===44){txt('Source detail',960,185,79);row(2,44,390);mono('S3     /     ORIGINAL STATEMENT',960,577,mint);txt('Did the loader hear the same ring as the attendant?',960,698,53)}
if(a===51.3){txt('Review claims',960,159,76);mono('ADAPTION LABS     /     AI SUGGESTIONS',960,266,mint);['Bell     →     Van','Van     →     Blackout','Blackout     →     Bell'].forEach((s,i)=>spawn(51.45+i*.44,960,410+155*i,()=>{let ok=t>56+i*.55;box(-575,-63,1150,126);mono('S'+(i+1),-486,0);txt(s,-355,0,45,white,'left');box(302,-22,44,44,ok?mint:panel,dim,8);if(ok)stroke('M310 0 l10 11 l18 -24','#0a201d',5);txt('Include',446,0,33)}))}
if(a===58.35){txt('Edit statements',960,180,77);row(2,58.35,366);mono('AMENDED DRAFT',960,550,mint);let word='after'.slice(0,Math.floor(5*at(60.65,.68)));txt('The lights went out '+(t<60.65?'before':word)+' the yard bell rang.',960,646,53);if(t>61.34)txt('Bell    →    Van    →    Blackout',960,801,54,mint)}
if(a===64){txt('Review note',960,162,77);box(260,276,1400,550);mono('NORTH YARD     /     FOLLOW UP',960,369,mint);txt('Did both witnesses hear the same ring?',960,491,55);txt('Check the bell log for a second ring after the blackout.',960,590,39,dim);box(714,680,492,96,mint,mint);txt(t<69?'Download':'Review note saved',960,728,40,'#062524')}
}
function draw(f){t=f/24;c.drawImage(bg,0,0);let marks=[0,8,15.7,44,51.3,58.35,64,71],a=marks.filter(x=>x<=t).pop()
mono('VERITAS AI    /    FOR07',286,60);mono('NORTH YARD     '+String(marks.indexOf(a)+1).padStart(2,'0')+' / 08',1620,60)
c.save();c.translate(960,510);let z=1+.035*at(a,6)-.14*(1-at(a,.32));c.scale(z,z);c.translate(-960,-510);scene(a);c.restore()
let q=sub.filter(([x])=>x<=t).pop()
if(q&&t<80.35&&!(t>=58.4&&t<64)){let s=q[1];c.font='500 39px Inter';let w=c.measureText(s).width+130;box(960-w/2,929,w,90,'#0c1521ef','#ffffff2f',45);dot(1010-w/2,974,8,mint);txt(s,979,974,39)}
c.fillStyle=mint;c.fillRect(0,1075,W*t/83,5)
}
if(process.argv[2]==='test'){for(let s of [6,11,18.6,31,38,42,48,57,63,70,79]){draw(s*24);fs.writeFileSync('test'+s+'.jpg',C.toBuffer('image/jpeg',85))}}
else (async()=>{for(let f=0;f<83*24;f++){draw(f);if(!process.stdout.write(C.toBuffer('image/jpeg',93)))await new Promise(r=>process.stdout.once('drain',r))}})()

