export type SlipPixels={width:number;height:number;data:Uint8ClampedArray};
export type SlipImageMode="background"|"contrast";

// Keep processing local and bounded: one grayscale buffer and two column sums.
export function prepareSlipPixels(pixels:SlipPixels,mode:SlipImageMode="background"){
  const {width,height,data}=pixels,count=width*height;
  if(!count)return;
  const gray=new Uint8Array(count);let average=0;
  for(let p=0;p<count;p++){
    const i=p*4,alpha=data[i+3]/255;
    gray[p]=Math.round((.299*data[i]+.587*data[i+1]+.114*data[i+2])*alpha+255*(1-alpha));
    average+=gray[p];
  }
  if(average/count<100)for(let p=0;p<count;p++)gray[p]=255-gray[p];
  const write=(p:number,value:number)=>{const i=p*4;data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;};
  if(mode==="contrast"){
    const histogram=new Uint32Array(256);for(const value of gray)histogram[value]++;
    let low=0,high=255,total=0;
    for(let i=0;i<256;i++){total+=histogram[i];if(total>=count*.02){low=i;break;}}
    total=0;for(let i=255;i>=0;i--){total+=histogram[i];if(total>=count*.02){high=i;break;}}
    const range=Math.max(60,high-low);
    for(let p=0;p<count;p++)write(p,Math.max(0,Math.min(255,(gray[p]-low)*255/range)));
    return;
  }
  // Local mean and variance suppress pale watermarks without globally darkening them.
  const radius=Math.max(8,Math.min(32,Math.round(Math.min(width,height)/45)));
  const sums=new Float64Array(width),squares=new Float64Array(width);
  const row=(y:number,direction:number)=>{for(let x=0;x<width;x++){const value=gray[y*width+x];sums[x]+=direction*value;squares[x]+=direction*value*value;}};
  for(let y=0;y<=Math.min(radius,height-1);y++)row(y,1);
  for(let y=0;y<height;y++){
    if(y>0){if(y-radius-1>=0)row(y-radius-1,-1);if(y+radius<height)row(y+radius,1);}
    const rows=Math.min(height-1,y+radius)-Math.max(0,y-radius)+1;
    let sum=0,squared=0;
    for(let x=0;x<=Math.min(radius,width-1);x++){sum+=sums[x];squared+=squares[x];}
    for(let x=0;x<width;x++){
      if(x>0){if(x-radius-1>=0){sum-=sums[x-radius-1];squared-=squares[x-radius-1];}if(x+radius<width){sum+=sums[x+radius];squared+=squares[x+radius];}}
      const area=rows*(Math.min(width-1,x+radius)-Math.max(0,x-radius)+1),mean=sum/area;
      const deviation=Math.sqrt(Math.max(0,squared/area-mean*mean));
      const threshold=mean*(1+.22*(deviation/128-1));
      write(y*width+x,gray[y*width+x]<=threshold?0:255);
    }
  }
}
