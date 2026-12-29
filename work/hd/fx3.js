const Glint = (() => {
  // Control points in source pixels relative to the feet, in side, front and rear views.
  const down = [
    [-77,-63, -33,-136, 94,-117, 78,-12],
    [-44,-98, 57,-109, 67,1, -5,16],
    [-47,-51, -16,-135, 85,-141, 19,-80]
  ], lift = [
    [-47,-24, 25,41, 136,-50, -1,-111],
    [-31,8, 63,48, 88,-51, 5,-66],
    [8,-46, 76,-57, 73,-119, -7,-123]
  ], sweep = [
    [-68,-38, -30,8, 88,-6, 80,-61],
    [-86,-48, -75,16, 48,31, 76,-41],
    [-83,-66, -59,-131, 56,-137, 78,-61],
    [-60,-35, -46,-97, 57,-115, 84,-72]
  ];
  const cap = n => Math.max(0,Math.min(1,n));
  // Paint a tapered stroke on the sprite grid. No subpixel canvas strokes.
  function ribbon(g,point,a,b,width,opacity,step=2) {
    if (opacity<=0 || b-a<.01) return;
    g.save();
    g.globalAlpha *= opacity;
    g.beginPath();
    const count=Math.ceil((b-a)*148);
    for(let i=0;i<=count;i++) {
      const q=i/count, p=point(a+(b-a)*q);
      const w=1+Math.floor(width*Math.sin(Math.PI*q)*(.35+.55*q)/step);
      g.rect(step*Math.round(p[0]/step-w*.5),step*Math.round(p[1]/step-w*.5),step*w,step*w);
    }
    g.fill();
    g.restore();
  }
  function arc(g,x,y,d,weapon,move,u,shape) {
    if (!(u>=0 && u<1)) return;
    const knife=weapon===1, heavy=weapon===2;
    const stab=shape===1;
    const reach=knife ? .69 : heavy ? 1 : .92;
    const dir=d*Math.PI/4, cs=Math.cos(dir),sn=Math.sin(dir);
    const k=cap((1-u)/.44)*cap(.3+u*5);
    g.save();
    g.translate(Math.round(x),Math.round(y));
    g.fillStyle='#fffde1';
    if (stab) {
      const len=knife?72:97, ht=knife&&move===0?42:52;
      const ray=(t,z=0)=>[cs*t*len-sn*z, -ht+.67*sn*t*len+cs*z];
      const end=.38+.62*cap(u/.33);
      ribbon(g,ray,.23+.56*u*u,end,knife?3.3:5,k*.92);
      if(!knife) ribbon(g,t=>ray(t,-5),.36+.54*u,end-.13,1.4,k*.63);
    } else {
      const curve=shape===0?down:shape===3?sweep:lift;
      const front=Math.abs(sn)>.99?1:Math.abs(sn)*.55;
      const side=d>=3&&d<=6?-1:1;
      const other=curve[sn<0 ? 2 : 1];
      const controls=curve===sweep && (d===5 || d===7) ? sweep[3]
        : curve[0].map((n,i)=>n*(1-front)+other[i]*front);
      function point(t,scale=1) {
        const r=1-t;
        const at=i=>controls[i]*r*r*r+3*controls[i+2]*r*r*t+3*controls[i+4]*r*t*t+controls[i+6]*t*t*t;
        return [side*at(0)*reach*scale, -48+(at(1)+48)*reach*scale];
      }
      const tail=.98*cap((u-.07)/.9)**1.43;
      const head=cap(.23+u*2.03);
      ribbon(g,point,tail,head,heavy?9:knife?5:8,k*.95);
      if (!knife) {
        ribbon(g,t=>point(t,.80),Math.max(tail+.11,head-.33),head-.01,5,k*.91);
        if(heavy) ribbon(g,t=>point(t,1.07),tail+.02,head-.48,2,k*.61);
      }
    }
    g.restore();
  }
  function hit(g,x,y,d,u) {
    if (!(u>=0 && u<1)) return;
    const sign=d>=3&&d<=5?-1:1, fade=cap(1-u*1.95);
    g.save();
    g.translate(Math.round(x)+sign*4,Math.round(y)-56);
    if (fade>0) {
      g.save();
      g.globalAlpha*=fade;
      const glow=g.createRadialGradient(0,0,1,0,0,42);
      glow.addColorStop(0,'rgba(255,255,255,.88)');
      glow.addColorStop(.46,'rgba(255,243,249,.54)');
      glow.addColorStop(1,'rgba(234,232,255,0)');
      g.fillStyle=glow;
      g.fillRect(-42,-42,84,84);
      g.restore();
    }
    g.fillStyle='#fffef2';
    const start=-.35+.28*u, end=.43-.17*u*u;
    ribbon(g,t=>[sign*91*t, -82*t],start,end,4.4,cap((1-u)*2.6),3);
    g.restore();
  }
  return {arc,hit};
})();
