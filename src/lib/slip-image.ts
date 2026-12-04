// Decode through the browser so Safari-supported HEIC photos reach OCR as pixels.
export async function prepareSlipImage(file:File){
  const source=URL.createObjectURL(file),image=new Image();
  try{
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Could not decode slip"));image.src=source;});
    const longest=Math.max(image.naturalWidth,image.naturalHeight),scale=Math.min(2400/longest,Math.max(1,1800/longest));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const context=canvas.getContext("2d",{willReadFrequently:true});if(!context)throw new Error("Canvas unavailable");
    context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height),histogram=new Uint32Array(256);
    let average=0;for(let i=0;i<pixels.data.length;i+=4){const gray=Math.round(.299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2]);histogram[gray]++;average+=gray;}
    const count=canvas.width*canvas.height;let low=0,high=255,cumulative=0;
    for(let i=0;i<256;i++){cumulative+=histogram[i];if(cumulative>=count*.02){low=i;break;}}
    cumulative=0;for(let i=255;i>=0;i--){cumulative+=histogram[i];if(cumulative>=count*.02){high=i;break;}}
    const range=Math.max(60,high-low),invert=average/count<100;
    for(let i=0;i<pixels.data.length;i+=4){let gray=(.299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2]-low)*255/range;gray=Math.max(0,Math.min(255,gray));if(invert)gray=255-gray;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray;pixels.data[i+3]=255;}
    context.putImageData(pixels,0,0);return canvas;
  }finally{URL.revokeObjectURL(source);}
}
