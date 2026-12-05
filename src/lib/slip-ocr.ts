"use client";
import {combineSlipReadings,parseSlipText,slipFieldCount,type ParsedSlip} from "./transfers";
import {prepareSlipImage,slipDateRegion} from "./slip-image";
type Progress = (progress:number)=>void;
type OcrWorker = { recognize:(image:HTMLCanvasElement)=>Promise<{data:{text:string;confidence:number}}> ; setParameters:(params:Record<string,string>)=>Promise<unknown>; terminate:()=>Promise<void> };
type TesseractApi = {createWorker:(languages:string[],oem:number,options:{workerPath:string;corePath:string;langPath:string;gzip:boolean;cachePath:string;logger:(message:{progress?:number})=>void})=>Promise<OcrWorker>};
let loading:Promise<TesseractApi>|undefined;
function loadOcr():Promise<TesseractApi>{
  if(loading)return loading;
  loading=new Promise<TesseractApi>((resolve,reject)=>{
    const existing=(window as unknown as {Tesseract?:TesseractApi}).Tesseract;if(existing){resolve(existing);return;}
    const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js";script.crossOrigin="anonymous";
    script.onload=()=>{const api=(window as unknown as {Tesseract?:TesseractApi}).Tesseract;if(api)resolve(api);else reject(new Error("OCR unavailable"));};
    script.onerror=()=>{script.remove();reject(new Error("OCR download failed"));};document.head.appendChild(script);
  }).catch(error=>{loading=undefined;throw error;});return loading;
}
export async function readSlip(file:File,onProgress:Progress,signal:AbortSignal):Promise<{text:string;confidence:number;parsed:ParsedSlip}>{
  const api=await loadOcr();if(signal.aborted)throw new DOMException("Cancelled","AbortError");
  let worker:OcrWorker|undefined,phase=0,lastProgress=0;
  const cancel=()=>{void worker?.terminate().catch(()=>{});};signal.addEventListener("abort",cancel,{once:true});
  try{
    const image=await prepareSlipImage(file,"background");if(signal.aborted)throw new DOMException("Cancelled","AbortError");
    worker=await api.createWorker(["tha","eng"],1,{workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js",corePath:"https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0",langPath:"https://raw.githubusercontent.com/tesseract-ocr/tessdata_best/main",gzip:false,cachePath:"home-love-slip-best-v1",logger:message=>{const p=Math.round((message.progress??0)*(phase===0?25:phase===1?45:25)+(phase===0?0:phase===1?25:70));lastProgress=Math.max(lastProgress,p);if(!signal.aborted)onProgress(lastProgress);}});
    if(signal.aborted)throw new DOMException("Cancelled","AbortError");phase=1;
    await worker.setParameters({tessedit_pageseg_mode:"11",preserve_interword_spaces:"1",user_defined_dpi:"300"});
    const first=(await worker.recognize(image)).data;if(signal.aborted)throw new DOMException("Cancelled","AbortError");
    const firstParsed=parseSlipText(first.text);
    if(slipFieldCount(firstParsed)===6&&first.confidence>=80&&!firstParsed.requiresReview){onProgress(100);return {...first,parsed:firstParsed};}
    // Release the first canvas before decoding a fallback, especially on phones.
    image.width=image.height=1;
    const fallbackImage=await prepareSlipImage(file,"contrast");if(signal.aborted)throw new DOMException("Cancelled","AbortError");
    phase=2;await worker.setParameters({tessedit_pageseg_mode:"6"});
    const second=(await worker.recognize(fallbackImage)).data;if(signal.aborted)throw new DOMException("Cancelled","AbortError");
    const result=combineSlipReadings({...first,parsed:firstParsed},{...second,parsed:parseSlipText(second.text)});
    if(!result.parsed.date){
      // A small header crop isolates the date from account numbers and QR artwork.
      phase=3;
      try{
        const header=slipDateRegion(fallbackImage);
        await worker.setParameters({tessedit_pageseg_mode:"11"});
        if(signal.aborted)throw new DOMException("Cancelled","AbortError");
        const focused=(await worker.recognize(header)).data;
        if(signal.aborted)throw new DOMException("Cancelled","AbortError");
        const parsed=parseSlipText(focused.text);
        if(parsed.date){result.parsed.date=parsed.date;result.parsed.time??=parsed.time;result.text+="\n"+focused.text;result.confidence=Math.min(result.confidence,focused.confidence);}
      }catch{if(signal.aborted)throw new DOMException("Cancelled","AbortError");}
    }
    onProgress(100);return result;
  }finally{signal.removeEventListener("abort",cancel);await worker?.terminate().catch(()=>{});}
}
export async function slipImageHash(file:File){const bytes=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");}
