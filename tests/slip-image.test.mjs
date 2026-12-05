import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {prepareSlipPixels}=loadTs('src/lib/slip-pixels.ts',{});

function picture(width,height,background){
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,value=background(x,y);
    data.set([value,value,value,255],i);
  }
  return {width,height,data};
}
function dot(pixels,x,y,value){pixels.data.set([value,value,value,255],(y*pixels.width+x)*4);}
const at=(pixels,x,y)=>pixels.data[(y*pixels.width+x)*4];

test('pale patterned backgrounds become white while thin text and detached marks stay black',()=>{
  const p=picture(160,120,(x,y)=>218+(x*13+y*7)%30);
  for(let y=40;y<70;y++)for(let x=35;x<100;x++)if(x%12<3)dot(p,x,y,100);
  dot(p,40,33,95);dot(p,54,31,125);dot(p,0,0,80);dot(p,159,119,80);
  prepareSlipPixels(p);
  for(let y=40;y<70;y++)for(let x=35;x<100;x++)assert.equal(at(p,x,y),x%12<3?0:255);
  for(const [x,y] of [[40,33],[54,31],[0,0],[159,119]])assert.equal(at(p,x,y),0);
  assert.equal(at(p,120,80),255);
});

test('local shading and dark-mode slips retain text on a white background',()=>{
  const p=picture(160,120,x=>190+Math.round(x/159*60));
  for(const x of [2,50,100,157])for(let y=50;y<60;y++)dot(p,x,y,90);
  prepareSlipPixels(p);
  for(const x of [2,50,100,157]){assert.equal(at(p,x,55),0);assert.equal(at(p,x,80),255);}
  const dark=picture(100,80,()=>20);dot(dark,50,40,220);
  prepareSlipPixels(dark);assert.equal(at(dark,50,40),0);assert.equal(at(dark,20,20),255);
});

test('transparent pixels stay white and the fallback preserves grayscale detail',()=>{
  const p=picture(120,80,x=>140+x%100);
  p.data.set([0,0,0,0],0);prepareSlipPixels(p);assert.equal(at(p,0,0),255);assert.equal(p.data[3],255);
  const fallback=picture(120,80,x=>140+x%100);prepareSlipPixels(fallback,'contrast');
  const values=new Set(Array.from({length:120},(_,x)=>at(fallback,x,0)));
  assert.ok(values.size>2);
});

test('the date crop includes the header, preserves shape and caps enlargement',()=>{
  const draws=[];
  const {slipDateRegion}=loadTs('src/lib/slip-image.ts',{'./slip-pixels':{prepareSlipPixels}},{document:{createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},drawImage:(...args)=>draws.push(args)})})}});
  const image={width:1800,height:2100},cropped=slipDateRegion(image);
  assert.equal(cropped.width,2400);assert.equal(cropped.height,896);
  assert.deepEqual(draws[0],[image,0,0,1800,672,0,0,2400,896]);
  const small=slipDateRegion({width:800,height:1000});
  assert.equal(small.width,1200);assert.equal(small.height,480);
});
