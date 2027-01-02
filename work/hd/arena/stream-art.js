// Use the same integer screen pixels as the fighters at all three zooms.
const StreamArt=(()=>{
 const step=3.4,snap=x=>Math.round(x/step)*step;
 const period=2048,local=x=>x-period*Math.round(x/period);
 return {step,snap,period,local}
})();
