// Pixel Day harbour scene and moving spreader. Coordinates in two-CSS-pixel units.
export function harbor(pixelSvg) {
  const palette = {
    K:'#2b2426', M:'#2f3f55', P:'#f6f1e4', S:'#d9b47a', s:'#b08950',
    G:'#5d9fd3', g:'#cfe8f7', B:'#2f6fae', b:'#24578a', A:'#ecdfc3',
    R:'#d52a29', r:'#93404b',
  };
  let grid;
  const start = (w,h) => { grid = Array.from({length:h}, () => Array(w).fill('.')); };
  const rect = (x,y,w,h,c) => {
    for(let i=y; i<y+h; i++) grid[i].fill(c,x,x+w);
  };
  const line = (x,y,u,v,c) => {
    const n = Math.max(Math.abs(x-u),Math.abs(y-v));
    for(let i=0; i<=n; i++) rect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),1,1,c);
  };
  const box = (x,y,w,h,c) => {
    rect(x,y,w,h,'K');
    rect(x+1,y+1,w-2,h-2,c);
  };
  const cargo = (x,y,c,d) => {
    box(x,y,12,6,c);
    rect(x+1,y+4,10,1,d);
    for(let i=3;i<11;i+=2) rect(x+i,y+2,1,2,d);
  };

  start(96,52);
  // Distant crane and warehouses
  line(69,23,85,16,'G'); line(85,16,92,23,'G');
  rect(68,23,26,2,'R'); rect(84,16,2,23,'G'); rect(81,25,5,4,'G');
  line(84,29,79,41,'G'); line(85,29,90,41,'G');
  for(const x of [3,11,19,27,35,43,51]) {
    rect(x,35,8,11,'g'); line(x,35,x+7,31,'g');
    rect(x+4,33,4,2,'g');
  }
  // Cable-stayed gantry
  for(const x of [23,41,77]) line(x,14,61,3,'M');
  box(59,2,5,14,'B'); rect(60,0,1,2,'K'); rect(61,1,4,1,'B');
  for(const [x,u] of [[59,52],[62,68]]) {
    for(let i=0;i<5;i++) line(x+i,16,u+i,41,i===0||i===4?'K':i===3?'b':'B');
    box(u-1,39,7,4,'r');
  }
  box(54,28,16,4,'B');
  box(20,13,61,5,'R');
  for(let x=22;x<79;x+=6) {
    line(x,14,x+2,16,'r'); line(x+2,16,x+4,14,'r');
  }
  box(55,10,13,5,'R'); box(55,17,8,6,'g');
  rect(58,18,1,4,'M'); rect(59,21,3,1,'G');
  // Quay
  rect(49,43,47,7,'K'); rect(50,44,46,2,'S'); rect(50,46,46,4,'s');
  for(let x=52;x<96;x+=9) rect(x,46,3,4,'M');
  cargo(84,37,'B','b'); cargo(84,31,'S','s');
  // Ship, bridge and deck
  rect(10,21,1,8,'K'); rect(8,24,5,1,'K'); rect(11,22,4,2,'R');
  box(7,29,10,11,'A'); box(5,27,14,6,'P');
  for(let x=7;x<18;x+=3) rect(x,29,2,2,'B');
  box(9,34,4,6,'G');
  cargo(18,33,'S','s'); cargo(30,33,'G','B');
  for(let i=0;i<8;i++) {
    const x=3+Math.floor(i/3), end=48-Math.floor(i/2);
    rect(x,39+i,end-x,1,'K');
    if(i>0 && i<7) rect(x+1,39+i,end-x-2,1,i<4?'b':i===4?'B':'R');
  }
  for(const x of [7,11,15,40]) rect(x,41,2,1,'g');
  rect(0,47,49,2,'G');
  for(const [x,y,w] of [[2,49,8],[13,50,12],[29,49,5],[40,50,7],[20,47,9],[36,47,5]]) rect(x,y,w,1,'B');
  const harbor = pixelSvg(grid,palette,'Hamburg harbour');

  // The boom clips the cables as the spreader rises.
  start(12,25);
  for(const x of [2,9]) rect(x,0,1,18,'M');
  rect(1,17,10,2,'K'); rect(2,18,8,1,'S');
  cargo(0,19,'B','b');
  return {harbor,hoist:pixelSvg(grid,palette,'Container')};
}
