// Low plants tucked between the moving grass blades. The faint roots are
// painted into one tiny static sheet so patches need only a single blit.
const StreamHerbs=(()=>{
 const S=StreamArt.step;
 const plants=[
   // Spreading ferns. The pinnae catch the light along the upper edge.
   [
     '          4',
     '       3 43  3',
     '       343 32',
     ' 444   23232  22',
     '3  343  322 322',
     '   3233 21 32  2',
     '    22312112 21',
     '      21212321',
     '    3221111',
     '     11100',
     '       00'
   ],[
     '     4',
     '  4  34',
     '   343 3   3',
     '  3332 2 332',
     '    322 22',
     '  32 2212  33',
     ' 3322211233',
     '2  1211112',
     '    0010'
   ],[
     '         44',
     '   3 4  43',
     '    33 3323',
     '  33 22222   33',
     '    22122  232 2',
     ' 444311212221   2',
     '3  3221121122',
     '   2 110111',
     '     10 00'
   ],[
     '   4',
     '    3     34',
     '  433  3 33 3',
     '    32 232',
     '  3322122  22',
     '    2212122 2',
     ' 33211111',
     '2  11000'
   ],
   // Loose tussocks and the last few ripening ears.
   [
     '       5',
     '    4  4',
     '    44 3   4',
     '     3 3  4',
     '  3  3 2  3',
     '   3 2 2  2',
     ' 4 3 2 2 2  3',
     '  3221 212 2',
     '  21212121 2',
     '  1121111 1',
     '   101 101'
   ],[
     '    3',
     '    3  4    3',
     '  4 3 3  3 3',
     '  3 2 3  2 2  4',
     '3 2 212 32 2 3',
     ' 212111 212 2',
     ' 11110011111',
     '  00  010 0'
   ],[
     '      5',
     '     55',
     '     3',
     '     3',
     ' 5   2',
     ' 44  2  4',
     '  3  2  3',
     '  3  1 2',
     ' 22 31 2 3',
     '  2121212',
     '  111110',
     '   0100'
   ],[
     '       4',
     '  3 3  3  4',
     '  3 2  3 3',
     '3 2 12 2 2  3',
     ' 21 2211 2 2',
     ' 11111111 1',
     '   0100 00'
   ],
   // Small, scattered flowers. 6 is cream, 7 the warm yellow centre.
   [
     '    6',
     '   676',
     '    3   67',
     '    2   3',
     '  4 2 3 2  3',
     '   3212 2 2',
     ' 321211212',
     '  1110111',
     '   00 00'
   ],[
     '       66',
     '       7',
     '       3',
     '   4   2  3',
     '    3  2  2',
     '  3 2 31 2',
     '  1221212',
     '    1111',
     '     00'
   ],[
     '         77',
     '    6    3',
     '    77   3   67',
     '     3   2   2',
     '  4  2 3 2  2',
     '   3 2 2 1  2 3',
     '  211212111112',
     '    11111010',
     '     010  0'
   ],[
     '      67',
     '     3',
     ' 77  3',
     '  3  2  3',
     '  2 31 2',
     '  12112',
     '   0110'
   ]
 ];
 const tones=[
   '0e2229 183233 284240 38534c 526357 676a52 8a8d7d 807751',
   '172e2d 2a3d31 3e5039 53684b 6d8056 938856 afac8b a3985e',
   '2b3a2b 414e33 5b683d 74834a 919755 b1a263 cdc6a1 c9af65',
   '454c30 5b6338 798043 95994e b0ad64 d2bc72 e2dab2 dfc473',
   '596038 72763b 929349 b0ac5a cbc270 e2c77a f4e7bc f0ce7c'
 ];
 const sheet=document.createElement('canvas');
 const stride=18,rows=13;
 sheet.width=plants.length*stride;
 sheet.height=tones.length*rows;
 const ctx=sheet.getContext('2d');
 const cache=tones.map((palette,light)=>{
   const colors=palette.split(' ').map((v,i)=>'#'+v+['58','9d','cc','df','e4','df','f2','ec'][i]);
   return plants.map((art,seed)=>{
     const left=seed*stride,top=light*rows;
     const w=Math.max(...art.map(row=>row.length)),h=art.length;
     for(let y=0;y<h;y++)for(let x=0;x<art[y].length;x++){
       const v=art[y][x];
       if(v===' ')continue;
       ctx.fillStyle=colors[v];
       ctx.fillRect(left+x,top+y,1,1)
     }
     const width=w*S,height=h*S;
     return {width,height,frame:sheet,left,top,w,h,draw(g,x,y){
       g.drawImage(sheet,left,top,w,h,x-(w>>1)*S,y-height,width,height)
     }}
   })
 });
 return {make:(seed,light)=>cache[light][seed]}
})();
