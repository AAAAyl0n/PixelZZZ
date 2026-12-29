// Draw on a native 15 × 16 grid. Column 7 is the centre of the face.
// Opposite oblique views use complementary anchors on the shared grid.
const ink = {
  '.': 0,
  K: 0x18141e, k: 0x28242e, j: 0x403842,
  a: 0x4d1929, b: 0x84202f, c: 0xb12735, r: 0xda3742, R: 0xed5053,
  H: 0xff7770, L: 0xffa08b,
  w: 0xfff7e6, v: 0xd4c6c0, s: 0xb7bbcc,
  q: 0x89534c, n: 0xc17b62, t: 0xe9aa83, S: 0xffd3a5, F: 0xffe3bd,
  E: 0x20131e, e: 0x511c25, g: 0xe7891c, W: 0xfffeff
};
function draw(name, art) {
  const rows = art.trim().split(/\s+/);
  if (rows.length !== 16 || rows.some(r => r.length !== 15))
    throw Error(name + '\n' + rows.map((r,i) => i+' '+r.length+' '+r).join('\n'));
  const v = Array.from(rows.join(''), ch => {
    if (!Object.hasOwn(ink,ch)) throw Error(name + ' ' + ch);
    return ink[ch];
  });
  return {w:15,h:16,p:[name==='back'?8:7,15],v};
}

const front = draw('front', `
..K.........K..
..KK.......KK..
..KcK.....KcK..
..KwrKKKKKrwK..
..KwvKRrrKwsK..
..KvwRrrRwvjK..
..KjRHrRrrRsK..
.KrRHLHrrHHrcK.
.KcrRrRHrcrrcK.
KbrcbcrrccbcrbK
KkcbEEcrcEEbcjK
.KkaWeSbSeWakK.
KjkkWgFFFgWkkjK
.KkknSFFFSnkkK.
..KaKtSFStKaK..
...KKqqnqqKK...
`);

// Match Anby's quarter-view face relative to the nape, including the
// single-pixel far brow, clear nose bridge and one row below the near eye.
const angle = draw('angle', `
...........K...
...K......KK...
...KK....KrK...
...KcKKKKjrsK..
...KwvRrKvwvK..
..KRrrRHrKwsK..
.KrRHrrrRKjckK.
.KRHHLrrHHrrcK.
KcrrRrHHrrcckKK
KbrRrrrHrrrcbK.
KcEttrrccbrcbkK
KWeSSEEccrbajK.
KWgFFeWbbakKkkK
.KtFFgWSbakkjK.
..KtSStKkaKbK..
...KKKKKKKbK...
`);

const profile = draw('profile', `
.........K.....
........KK.....
.......KcK.....
....KKKjrsK....
...KrRKvwvKK...
..KRHrrKwsRrK..
.KrHRrrrKRrrK..
.KRrRHHRrHrccK.
KcRHLRrRrrcbkK.
.KbcctrrcbbkjkK
.KSEEtcrcKakkK.
.KSeWStbKkjkkjK
.KSgWFtKkkjjkK.
..KSFFtnKkkkK..
..KtFStnaKbK...
...KqqqKbcK....
`);

const north = draw('north', `
..K.........K..
..KK.......KK..
..KjK.....KjK..
..KkjKKKKKjkK..
..KsjKrRrKkkK..
..KjkRrrRrjkK..
..KsRrrRrRrKK..
.KcrrHHrHHLrcK.
.KcrrRHHRrrrcK.
KbcrrrcrrccrcbK
.KjbcccrccbcbK.
KkjkbbcbccbjkjK
.KkkjkbkbkjjkK.
..KkjkjjjkjkK..
.KkbkKkkkKbkkK.
..KcKkKKKkKcK..
`);

// Turn the ears with the skull. On the right-rear view the nearer ear
// sits on screen right. The far ear is cropped by the crown on the left.
const back = draw('back', `
...........K...
...K......KK...
...KK....KjK...
...KjKKKKjkK...
...KkKRrKjjK...
..KKrRrrKjkKK..
..KcrrRrrKkrK..
.KbcRrRHLrHRrK.
.KbccrrRrHHRrrK
KkjbcrrcrrccrK.
..KkbccrrccbcK.
KkjkbbcbccbbcK.
.KkjkjbkbkjkkK.
..KkkjjkjkkkK..
..KkbKkkjKcK...
...KcKkKKKK....
`);

// Only the left ear carries silver cuffs. Keep the same silhouette on
// either side, then replace the two glints with fur in the reverse view.
function reverseView(src) {
  const {w,h,p} = src;
  const v = src.v.map((_,i) => {
    const color = src.v[i + w - 1 - 2*(i%w)];
    return color === ink.s ? ink.j : color;
  });
  return {w,h,p:[w-p[0],p[1]],v};
}
const threeRight = reverseView(angle);

const profileRight = reverseView(profile);
const backLeft = reverseView(back);
backLeft.v[3*backLeft.w+3]=ink.s;
backLeft.v[5*backLeft.w+3]=ink.s;
module.exports = {front,angle,threeRight,profile,back,north,profileRight,backLeft};
