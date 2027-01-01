import { db } from "../db/client";
import { tokenHash } from "./password";
import { Prisma } from "@prisma/client";
const ATTEMPTS=6,WINDOW=15*60*1000;
export const loginKey=(email:string)=>tokenHash("login:"+email.trim().toLowerCase());
export async function allowLogin(email:string,now=new Date()):Promise<boolean>{
 const key=loginKey(email);
 // Count before checking passwords. An unknown account and a wrong password follow the same limit.
 try{return await db.$transaction(async t=>{
  const row=await t.loginThrottle.findUnique({where:{key}});
  if(row&&row.windowUntil>now&&row.attempts>=ATTEMPTS)return false;
  if(!row||row.windowUntil<=now){await t.loginThrottle.upsert({where:{key},create:{key,attempts:1,windowUntil:new Date(now.getTime()+WINDOW)},update:{attempts:1,windowUntil:new Date(now.getTime()+WINDOW)}});return true;}
  await t.loginThrottle.update({where:{key},data:{attempts:{increment:1}}});return true;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable})}catch{return false}
}
export async function resetLogin(email:string){await db.loginThrottle.deleteMany({where:{key:loginKey(email)}})}
