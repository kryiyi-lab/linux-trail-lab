const c=art.getContext('2d')
function draw(){
let w=art.width=Math.round(84*banner.clientWidth/banner.clientHeight),x=w-69
function r(a,b,d,e,f){c.fillStyle=f;c.fillRect(Math.round(a),Math.round(b),d,e)}
for(let i=0;i<84;i++)r(0,i,w,1,['#ffbd84','#ffc891','#ffd49b','#ffdda6','#ffe6ad'][Math.min(4,i>>3)])
for(let j=-12;j<=12;j++){let k=Math.round(Math.sqrt(144-j*j));r(x-41-k,26+j,k*2,1,'#fff8ca')}
for(let a of [x-117,x+31,x-10])for(let j=0;j<3;j++)r(a-5*j,10+3*j+(a%7),11+j*8,3,'#fff2ca')
;['#ef9864','#ce7053','#744b48','#35343a'].forEach((col,j)=>{
for(let i=0;i<w;i++){
let t=w-i,y=44+j*10+Math.sin(t/17+j*4)*6+Math.sin(t/7)*2+Math.sin(i*8)*1.3
if(j==3)y=65+Math.abs(t-60)*.15+Math.sin(i/5)
r(i,y,1,84,col)
if(j>0&&i%7==0&&Math.abs(t-58)>20){let h=5+Math.floor((1+Math.cos(i))*j*3);for(let l=0;l<h;l++){let b=Math.floor(l*.23);r(i-b,y-h+l,2*b+1,2,col)}}
}})
let pal={k:'#23242c',w:'#fff4d9',o:'#ff952b',g:'#85818a',b:'#c24b22',a:'#ff763d'}
;['    kkkkk   ','   kggkkkk  ','  kkkkkkkkk ','  kkkwwkkwwk','  kkwkwkwkwk','  kkwwwwoook',' kkkwwwoooow','kbkkkwwwwwwk','kakkkkwwwwwk','kakkkkwwwwwk','kbkkkwwwwwwk',' kkkkwwwwwkk','  kkkkkkkkk ','  oooo oooo '].forEach((s,j)=>[...s].forEach((v,i)=>{if(pal[v])r(x+i*2,38+j*2,2,2,pal[v])}))
}
onresize=draw;draw()
