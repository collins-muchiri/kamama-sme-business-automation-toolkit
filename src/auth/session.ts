import { db } from "../db/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { tokenHash,verifyPassword } from "./password";
export type Context={orgId:string;actorId:string;role:string};
export async function session(){
 const token=(await cookies()).get("kamama_session")?.value;
 if(!token)return null;
 const s=await db.session.findUnique({where:{tokenHash:tokenHash(token)}});
 if(!s||s.expiresAt<=new Date())return null;
 const member=await db.membership.findUnique({where:{userId_orgId:{userId:s.userId,orgId:s.orgId}},include:{org:true}});
 return member?{orgId:member.orgId,actorId:member.userId,role:member.role,org:member.org}:null;
}
export async function requireSession(){const s=await session();if(!s)redirect("/login");return s}
export async function login(email:string,password:string){
 const user=await db.user.findUnique({where:{email:email.trim().toLowerCase()},include:{memberships:true}});
 if(!user||!verifyPassword(password,user.passwordHash)||!user.memberships.length)return false;
 const token=randomBytes(32).toString("hex"), expiresAt=new Date(Date.now()+8*3600*1000);
 await db.session.create({data:{tokenHash:tokenHash(token),userId:user.id,orgId:user.memberships[0].orgId,expiresAt}});
 (await cookies()).set("kamama_session",token,{httpOnly:true,sameSite:"strict",secure:process.env.APP_URL?.startsWith("https://")??false,path:"/",expires:expiresAt});
 return true;
}
export async function logout(){const jar=await cookies();const token=jar.get("kamama_session")?.value;if(token)await db.session.deleteMany({where:{tokenHash:tokenHash(token)}});jar.delete("kamama_session")}
