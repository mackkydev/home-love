"use client";
import { useCallback, useEffect, useState } from "react";
import { cloud, isAppAdmin } from "@/lib/cloud";
import AdminPanel from "../AdminPanel";
import CloudAuth from "../CloudAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ErrorFeedback from "../ErrorFeedback";
import { useAppLanguage } from "../ToastProvider";
export default function AdminPage(){
 const language=useAppLanguage();
 const en=language==="en";
 const router=useRouter();
 const [state,setState]=useState<"loading"|"login"|"admin"|"denied">("loading");
 const [error,setError]=useState("");
 const check=useCallback(async()=>{
  if(!cloud){setError(en?"The service is unavailable. Please try again later.":"หน้านี้ต้องเชื่อมต่อ Supabase");setState("denied");return;}
  try{const {data,error:sessionError}=await cloud.auth.getSession();if(sessionError)throw sessionError;setState(!data.session?"login":await isAppAdmin()?"admin":"denied");}
  catch(cause){setError(cause instanceof Error?cause.message:(en?"Could not verify access":"ตรวจสอบสิทธิ์ไม่สำเร็จ"));setState("denied");}
 },[en]);
 useEffect(()=>{let disposed=false;const requestCheck=()=>{if(!disposed)void check();};const initial=setTimeout(requestCheck,0);const sub=cloud?.auth.onAuthStateChange(()=>{setTimeout(requestCheck,0);});return()=>{disposed=true;clearTimeout(initial);sub?.data.subscription.unsubscribe();};},[check]);
 if(state==="admin")return <AdminPanel language={language} onClose={()=>router.push("/")}/>;
 if(state==="denied")return <section className="account-disabled"><h1>{en?"Administration":"เฉพาะผู้ดูแลระบบ"}</h1><ErrorFeedback message={error||(en?"You do not have permission for this action. Contact the household administrator.":"บัญชีนี้ไม่มีสิทธิ์จัดการผู้ใช้")}/><Link href="/">{en?"Back to home":"กลับหน้าหลัก"}</Link></section>;
 return <CloudAuth checking={state==="loading"} recoveryMode={false} language={language} cloudError={error} onRetry={()=>void check()} onRecoveryComplete={()=>void check()}/>;
}
