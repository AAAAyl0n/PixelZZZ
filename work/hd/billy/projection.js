// Only a pair of unedited heads may use the intermediate turn drawing.
const billyStock=Object.fromEntries(['front','three','side','turn','back'].map(key=>{
 const id='b_'+key;
 return [id,Parts[id].v.slice()];
}));
function billyOriginal(id){
 const a=Parts[id],b=billyStock[id];
 return !a.customSize&&a.v.length===b.length&&b.every((c,i)=>a.v[i]===c);
}
