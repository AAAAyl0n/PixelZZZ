// Actors already store projected footpoints and a vertical displacement.
// Horizontal units are world units. Z is measured in the existing sprite
// height units (physical height multiplied by cos(camera elevation)).
const FieldProjection=(()=>{
 const depth=.78,sx=.62,sy=.33;
 return Object.freeze({
   depth,sx,sy,
   view:(x,y,z)=>[x,y*depth-z],
   shadow:(x,y,z)=>[x+sx*z,y*depth+sy*z]
 })
})();
