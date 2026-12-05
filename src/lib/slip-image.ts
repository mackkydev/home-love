import {prepareSlipPixels,type SlipImageMode} from "./slip-pixels";

// Decode through the browser so Safari-supported HEIC photos reach OCR as pixels.
export async function prepareSlipImage(file:File,mode:SlipImageMode="background"){
  const source=URL.createObjectURL(file),image=new Image();
  try{
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Could not decode slip"));image.src=source;});
    const longest=Math.max(image.naturalWidth,image.naturalHeight),scale=Math.min(2400/longest,Math.max(1,1800/longest));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const context=canvas.getContext("2d",{willReadFrequently:true});if(!context)throw new Error("Canvas unavailable");
    context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    prepareSlipPixels(pixels,mode);
    context.putImageData(pixels,0,0);return canvas;
  }finally{URL.revokeObjectURL(source);}
}

export function slipDateRegion(image:HTMLCanvasElement){
  const canvas=document.createElement("canvas");
  const headerHeight=Math.max(1,Math.ceil(image.height*.32));
  const scale=Math.min(1.5,2400/Math.max(1,image.width));
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(headerHeight*scale));
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas unavailable");
  context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,image.width,headerHeight,0,0,canvas.width,canvas.height);
  return canvas;
}
