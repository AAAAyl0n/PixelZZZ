// [BROWSER=webkit] node work/hd/painter/scene-test.cjs [dist/index.html | https://…/]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

// Sample the same maple cell in the editor and in the battle renderer.
function pixel(board){
 const c=board||document.createElement('canvas');
 if(!board){
   c.width=128;c.height=120;
   const g=c.getContext('2d'),s=StreamArt.step;
   g.scale(1/s,1/s);
   StreamTrees.make(9).draw(g,64*s,111*s,0)
 }
 return [...c.getContext('2d').getImageData(Math.floor(c.width*64.5/128),Math.floor(c.height*48.5/120),1,1).data]
}

(async()=>{
 const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
 url.searchParams.set('scene','stream');url.hash='paint';
 const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:960}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const studio=p.locator('#pixelStudio'),board=studio.locator('#board');
   const click=sel=>studio.locator(sel).click();
   const library=name=>click('#librarySwitch [data-library='+name+']');
   const asset=id=>click('#list button[data-part="'+id+'"]');
   const hero=()=>p.evaluate(()=>[Parts.front.variant,Parts.front.v]);
   await p.goto(url.href);
   await board.waitFor({state:'visible'});
   const original=await hero(),title=await studio.locator('#title').innerText();
   await library('scene');
   assert.equal(await studio.locator('#list button').count(),73);
   assert.equal(await studio.locator('#list label').count(),12);
   await studio.locator('#sceneFilter').selectOption('云杉');
   assert.equal(await studio.locator('#list button').count(),8);
   await click('#variants [data-variant=spruce-8]');
   assert.equal(await studio.locator('#title').textContent(),'云杉 08');
   const zoom=()=>studio.locator('#fit').textContent();
   const fit=await zoom();
   await click('#plus');assert.notEqual(await zoom(),fit);
   await click('#fit');assert.equal(await zoom(),fit);
   await studio.locator('#sceneFilter').selectOption('');
   for(const id of ['spruce-1','reed-1','rock-1','wet-1','fern-1','grass-1','flower-1','pillar-1','fish-1','roof-tower','roof-ac','maple-gold']){
     await asset(id);
     assert(await board.isVisible(),id)
   }
   const before=await board.evaluate(pixel),ink=[255,0,221,255];
   assert.deepEqual(before,await p.evaluate(pixel),'board does not match the battle sprite');
   assert.notDeepEqual(before,ink);
   await click('button[data-tool=pen]');
   await studio.locator('#hex').fill('FF00DD');
   await studio.locator('#hex').press('Enter');
   const {width,height}=await board.boundingBox();
   await board.click({position:{x:width*64.5/128,y:height*48.5/120}});
   await p.mouse.move(0,0);
   assert.deepEqual(await board.evaluate(pixel),ink);
   await click('#undo');assert.deepEqual(await board.evaluate(pixel),before);
   await click('#redo');assert.deepEqual(await board.evaluate(pixel),ink);
   // Export each format from the scene library and apply it to the
   // restored sprite. Neither action should touch the character save.
   async function download(button){
     await click('#file');
     const [file]=await Promise.all([p.waitForEvent('download'),click(button)]);
     return file.path()
   }
   async function importFile(button,path){
     await click('#file');
     const [picker]=await Promise.all([p.waitForEvent('filechooser'),click(button)]);
     await picker.setFiles(path);
     await studio.locator('#list button.edited').waitFor();
     assert.deepEqual(await board.evaluate(pixel),ink)
   }
   const png=await download('#pngSave'),json=await download('#projectSave');
   await click('#restore');await importFile('#pngRead',png);
   await click('#restore');await importFile('#projectRead',json);
   await library('hero');
   assert.equal(await studio.locator('#title').innerText(),title);
   await library('scene');
   await p.click('#motionOpen');await studio.locator('#mScene').waitFor({state:'visible'});
   await p.click('#paintOpen');await board.waitFor({state:'visible'});
   assert.deepEqual(await hero(),original);
   await click('#toGame');assert.deepEqual(await p.evaluate(pixel),ink);
   await p.reload();await p.evaluate(()=>arenaReady);
   assert.deepEqual(await p.evaluate(pixel),ink,'lost local maple edit');
   await p.click('#paintOpen');await library('scene');await asset('maple-gold');
   await click('#restore');assert.deepEqual(await board.evaluate(pixel),before);
   await click('#toGame');assert.deepEqual(await p.evaluate(pixel),before);
   assert.deepEqual(await hero(),original);
   assert.deepEqual(errors,[]);
   console.log('Scene library, painting, history, switching, battle sprites and local save passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
