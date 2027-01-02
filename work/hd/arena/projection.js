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

// Roof geometry uses actual XYZ lengths. Use a thirty-degree
// depression angle for the roof, the equipment and the district below.
// Round the *result* of each projection, never the input dimensions.
const RoofProjection=(()=>{
 const depth=.50,rise=Math.sqrt(1-depth*depth);
 const sx=-.94,sy=.52;
 const at=(x,y,z=0)=>[Math.round(x),Math.round(depth*y-rise*z)];
 const shadow=(x,y,z)=>[Math.round(x+sx*rise*z),Math.round(depth*y+sy*rise*z)];
 return Object.freeze({depth,rise,sx,sy,at,shadow})
})();
