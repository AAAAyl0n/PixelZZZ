// Per-stroke pose corrections, in the unscaled pixel coordinates of the rig.
// Frames 0 and duration are implicit zero offsets. Keys interpolate to the right.
const StudioMotion = {
 data: {},
 blank: Array(14).fill(0),
 side(d){return d>=2&&d<=5?-1:1},
 sample(rows,f,n){
   if(!rows?.length||f<=0||f>=n)return this.blank;
   let a={f:0,v:this.blank,e:0},b={f:n,v:this.blank};
   for(const row of rows){
     if(row.f===f)return row.v;
     if(row.f>f){b=row;break}
     a=row
   }
   let t=(f-a.f)/(b.f-a.f);
   if(a.e===1)t=t*t*(3-2*t);else if(a.e===2)t=0;
   return a.v.map((v,i)=>v+(b.v[i]-v)*t)
 },
 pose(s,d,f,n){
   if(!s)return this.blank;
   const common=this.sample(s.all,f,n),local=this.sample(s[d],f,n),sign=this.side(d);
   return common.map((v,i)=>v*([0,2,3,5,7,8,10,12].includes(i)?sign:1)+local[i])
 }
};
