import { db } from "../db/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { tokenHash,verifyPassword,hashPassword } from "./password";
import { allowLogin,resetLogin } from "./throttle";
const dummyHash=hashPassword("invalid-account-placeholder");
export type Context={orgId:string;actorId:string;role:string};
export async function session(){
 const token=(await cookies()).get("kamama_session")?.value;
 if(!token)return null;
 const s=await db.session.findUnique({where:{tokenHash:tokenHash(token)}});
 if(!s||s.expiresAt<=new Date())return null;
 const member=await db.membership.findUnique({where:{userId_orgId:{userId:s.userId,orgId:s.orgId}},include:{org:true}});
 return member?.active?{orgId:member.orgId,actorId:member.userId,role:member.role,org:member.org}:null;
}
export async function requireSession(){const s=await session();if(!s)redirect("/login");return s}
export async function login(email:string,password:string){
 email=email.trim().toLowerCase();
 if(!await allowLogin(email))return false;
 const user=await db.user.findUnique({where:{email},include:{memberships:{where:{active:true}}}});
 const valid=verifyPassword(password,user?.passwordHash??dummyHash);
 if(!user||!valid||!user.memberships.length)return false;
 await resetLogin(email);
 await db.session.deleteMany({where:{userId:user.id,expiresAt:{lte:new Date()}}});
 const token=randomBytes(32).toString("hex"), expiresAt=new Date(Date.now()+8*3600*1000);
 await db.session.create({data:{tokenHash:tokenHash(token),userId:user.id,orgId:user.memberships[0].orgId,expiresAt}});
 (await cookies()).set("kamama_session",token,{httpOnly:true,sameSite:"strict",secure:process.env.APP_URL?.startsWith("https://")??false,path:"/",expires:expiresAt});
 return true;
}
export async function logout(){const jar=await cookies();const token=jar.get("kamama_session")?.value;if(token)await db.session.deleteMany({where:{tokenHash:tokenHash(token)}});jar.delete("kamama_session")}
