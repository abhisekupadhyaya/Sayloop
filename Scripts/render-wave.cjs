// Draw a luminous, folded waveform at double resolution. Node 22+, no packages.
const {deflateSync, crc32} = require("node:zlib");
const {writeFileSync} = require("node:fs");
const W = 2160, H = 660;
const rgb = new Float32Array(W * H * 3);
const blob = x => Math.exp(-x*x);
const ease = x => Math.min(1,Math.max(0,x));
const mix = (a,b,t) => a + (b-a)*t;

function glow(x,y,sx,sy,light) {
  for (let i=0; i<W; i++) {
    const amount = blob((i/W-x)/sx);
    for (let j=0; j<H; j++) {
      const value = amount * blob((j/H-y)/sy);
      const p = (j*W+i)*3;
      for(let c=0;c<3;c++) rgb[p+c]+=value*light[c];
    }
  }
}

glow(0.03,0.13,.46,.85,[9,15,42]);
glow(0.42,1.05,.4,.43,[2,21,76]);
glow(0.86,0.2,.26,.62,[13,20,98]);
glow(0.65,.1,.17,.52,[0,29,80]);
glow(.89,.95,.15,.4,[49,20,112]);
glow(.99,.3,.10,.42,[0,47,114]);

// Each surface is a family of light paths. Folds concentrate their brightness.
function ribbon(profile, colors, strength, roughness) {
  const paths=1800;
  for (let i=0;i<W;i++){
    const x=i/W;
    const palette=colors.findIndex(([u])=>u>x);
    const [start,...a]=colors[palette-1], [end,...b]=colors[palette];
    const color=a.map((v,k)=>mix(v,b[k],(x-start)/(end-start)));
    const visibility=ease((x-.32)/.28)**4*strength;
    const {first,last,bulge,twist}=profile(x);
    for(let n=0;n<paths;n++){
      const t=n/paths;
      const y=(mix(first,last,t)+bulge*Math.sin(t*Math.PI)+twist*Math.sin(2*t*Math.PI))*H;
      if(y<0 || y>=H-1) continue;
      const base = (.7+.45*Math.cos(t*18)) + 8*blob(t*38) + 5*blob((1-t)*45);
      const strands = n%36===0 ? roughness : 0;
      const intensity = (base+strands)*visibility;
      const j=Math.floor(y);
      const p=(j*W+i)*3;
      for(let c=0;c<3;c++){
        const amp=intensity*color[c];
        rgb[p+c]+=amp*(j+1-y);
        rgb[p+3*W+c]+=amp*(y-j);
      }
    }
  }
}
ribbon(x=>({
  first:.64-.71*blob((x-.73)/.125)+.2*blob((x-.92)/.06),
  last:.72-.56*blob((x-.62)/.09)+.3*blob((x-.86)/.1),
  bulge:.15*Math.sin(18*x+1),twist:.028
}),[[0,0,1,6],[.59,0,5,19],[.77,1,3,18],[1,9,1,15]],.20,1);
ribbon(x=>({
  first:.71-.54*blob((x-.65)/.083)+.15*blob((x-.83)/.079)-.52*blob((x-1.02)/.11),
  last:.83-.33*blob((x-.58)/.077)-.48*blob((x-.84)/.085)-.21*blob((x-1)/.09),
  bulge:.12*Math.sin((x-.54)*22),twist:.032*Math.sin(x*34)
}),[[0,1,3,13],[.52,0,4,17],[.63,0,17,27],[.72,0,3,24],[.78,5,2,20],[.86,17,6,29],[1,3,14,34]],.82,5);
ribbon(x=>({
  first:.79-.29*blob((x-.56)/.088)+.22*blob((x-.73)/.08)-.6*blob((x-.875)/.12),
  last:.71-.16*blob((x-.61)/.06)+.13*blob((x-.85)/.08)-.4*blob((x-1.04)/.10),
  bulge:-.125*Math.cos(x*23+1),twist:.04*Math.sin(x*24)
}),[[0,0,2,15],[.54,1,11,32],[.64,0,4,23],[.74,0,11,35],[.86,12,7,21],[.92,15,8,18],[1,5,20,34]],.56,2);

let seed=128;
function noise() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return (seed/4294967296-.5)*3;
}
const scan=Buffer.alloc((3*W+1)*H);
for(let y=0;y<H;y++){
  let p=(W*3+1)*y;
  const prev=[0,0,0];
  scan[p++]=1;
  for(let x=0;x<W;x++){
    const grain=noise();
    const i=3*(y*W+x);
    const light=rgb[i]+rgb[i+1]+rgb[i+2];
    for(let c=0;c<3;c++){
      const base=[4,9,26][c];
      const value=rgb[i+c]+Math.max(0,light-240)*.132;
      const v=Math.min(255, Math.round(base+(255-base)*(1-Math.exp(-value/220))+grain));
      scan[p++]=(v-prev[c])&255;
      prev[c]=v;
    }
  }
}
function word(n){const b=Buffer.alloc(4); b.writeUInt32BE(n); return b;}
function chunk(type,data){
  const payload=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([word(data.length),payload,word(crc32(payload))]);
}
writeFileSync("Resources/Web/art/wave.png",Buffer.concat([
  Buffer.from("89504e470d0a1a0a","hex"),
  chunk("IHDR",Buffer.concat([word(W),word(H),Buffer.from([8,2,0,0,0])])),
  chunk("IDAT",deflateSync(scan,{level:9})),chunk("IEND",Buffer.alloc(0))
]));
