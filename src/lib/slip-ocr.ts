"use client";
type Progress = (progress:number)=>void;
type OcrWorker = { recognize:(image:File)=>Promise<{data:{text:string;confidence:number}}> ; terminate:()=>Promise<void> };
type TesseractApi = {createWorker:(languages:string[],oem:number,options:{workerPath:string;corePath:string;logger:(message:{progress?:number})=>void})=>Promise<OcrWorker>};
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
export async function readSlip(file:File,onProgress:Progress,signal:AbortSignal){
  const api=await loadOcr();if(signal.aborted)throw new DOMException("Cancelled","AbortError");
  let worker:OcrWorker|undefined;
  const cancel=()=>{void worker?.terminate();};signal.addEventListener("abort",cancel,{once:true});
  try{
    worker=await api.createWorker(["tha","eng"],1,{workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js",corePath:"https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0",logger:message=>{if(!signal.aborted)onProgress(Math.round((message.progress??0)*100));}});
    if(signal.aborted)throw new DOMException("Cancelled","AbortError");
    const {data}=await worker.recognize(file);if(signal.aborted)throw new DOMException("Cancelled","AbortError");return data;
  }finally{signal.removeEventListener("abort",cancel);await worker?.terminate().catch(()=>{});}
}
export async function slipImageHash(file:File){const bytes=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");}
