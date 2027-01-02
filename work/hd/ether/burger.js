// Keep each finished sprite immutable so deferred canvas draws can share it.
const BurgerArt=(()=>{
 const ink={
   '#':'#231820',s:'#a44221',b:'#dd7223',o:'#ffac32',y:'#ffda63',w:'#fff5b5',
   g:'#259435',l:'#a1ef29',r:'#cf232c',t:'#ff5940',m:'#57212a',p:'#a24527',
   a:'#a61235',f:'#ff3847',h:'#ff7b6c',x:'#fffef7'
 };
 function tile(w,h){
   const c=document.createElement('canvas');
   c.width=w;c.height=h;
   return c.getContext('2d')
 }
 const icon=tile(22,20);
 function paint(rows,x,y){
   rows.forEach((row,j)=>[...row].forEach((key,i)=>{
     if(key==='.')return;
     icon.fillStyle=ink[key];icon.fillRect(x+i,y+j,1,1)
   }))
 }
 paint([
   '.....######.....',
   '...##yyoyyo##...',
   '..#yywyoowooo#..',
   '.#ywyoowoooobb#.',
   '.#yooooooobbbb#.',
   '.#bbbbbbbbbsss#.',
   '#llggllllgllglg#',
   '#ggllgggglgglgg#',
   '.#tttrrrttttrr#.',
   '#pyyyyyyyyyoopm#',
   '#pppmyyppmmoypm#',
   '.#mmmmymmmmmmm#.',
   '.#oooooobbbbbs#.',
   '..#bbbbbsssss#..',
   '...##########...'
 ],0,5);
 paint([
   '..######..',
   '.#hhffff#.',
   '#hffxxfff#',
   '#fffxxffa#',
   '#fxxxxxxa#',
   '#fxxxxxxa#',
   '#fffxxffa#',
   '#fffxxfaa#',
   '.#aaaaaa#.',
   '..######..'
 ],12,0);
 const labels=[];
 function label(amount){
   if(labels[amount])return labels[amount];
   const digits=[[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],
     [7,4,7,1,7],[7,4,7,5,7],[7,1,1,2,2],[7,5,7,5,7],[7,5,7,1,7]];
   const chars=[[0,2,7,2,0],...Array.from(String(amount),n=>digits[n])];
   const c=tile(4*chars.length+1,7);
   for(const outline of [true,false])chars.forEach((rows,j)=>rows.forEach((v,i)=>{
     c.fillStyle=outline?'#11302a':i<2?'#e2ffac':'#5dff8e';
     for(let k=0;k<3;k++)if(v&(4>>k)){
       if(outline)c.fillRect(4*j+k,i,3,3);
       else c.fillRect(4*j+k+1,i+1,1,1)
     }
   }));
   return labels[amount]=c.canvas
 }
 function stamp(g,c,x,y,unit,center){
   const m=g.getTransform(),s=Math.max(1,Math.round(m.a*unit));
   g.resetTransform();g.imageSmoothingEnabled=false;
   g.drawImage(c,Math.round(x*m.a+m.e-center*s),Math.round(y*m.d+m.f)-c.height*s,c.width*s,c.height*s)
 }
 function draw(g,x,y,age){
   const u=age/.36,b=(age-.36)/.22;
   const lift=age<.36?(1-u)*(54+126*u):age<.58?48*b*(1-b):3*Math.sin((age-.58)*4);
   const size=1-Math.max(0,lift)*.006;
   g.save();
   g.fillStyle='#17122580';g.beginPath();g.ellipse(x,y,21*size,6*size,0,0,Math.PI*2);g.fill();
   stamp(g,icon.canvas,x,y-6-lift,2.75,8);
   g.restore()
 }
 function heal(g,x,y,age,amount){
   const t=age/.85;
   if(t>=1)return;
   const c=label(amount);
   g.save();
   g.globalAlpha*=Math.min(1,(1-t)*3);
   stamp(g,c,x,y-105-48*t*(2-t),3.4,c.width/2);
   g.restore()
 }
 return {draw,heal,frame:icon.canvas}
})();
