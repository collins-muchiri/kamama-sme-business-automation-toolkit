import { db } from "../db/client";
import { hashPassword,verifyPassword } from "../auth/password";
import { z } from "zod";
import type { Context } from "../auth/session";
import { Prisma } from "@prisma/client";
const roles=z.enum(["SALES","INVENTORY","VIEWER"]);
const tx=<T>(f:(t:Prisma.TransactionClient)=>Promise<T>)=>db.$transaction(f,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
async function verifyActor(t:Prisma.TransactionClient,c:Context,owner=false){
 const m=await t.membership.findUnique({where:{userId_orgId:{userId:c.actorId,orgId:c.orgId}}});
 if(!m?.active||(owner&&m.role!=="OWNER"))throw Error("Not authorized");
 return m;
}
export async function createStaff(c:Context,email:string,password:string,role:string){
 email=z.email().max(200).parse(email.trim().toLowerCase());role=roles.parse(role);
 const passwordHash=hashPassword(password);
 return tx(async t=>{
 await verifyActor(t,c,true);
 if(await t.user.findUnique({where:{email}}))throw Error("Account already exists. Use the existing membership or contact the system administrator.");
 const u=await t.user.create({data:{email,passwordHash}});
 const m=await t.membership.create({data:{userId:u.id,orgId:c.orgId,role}});
 await t.audit.create({data:{orgId:c.orgId,actorId:c.actorId,action:"STAFF_CREATED",entityId:m.id}});return m;
 });
}
export async function changeStaff(c:Context,id:string,role:string,active:boolean){
 role=roles.parse(role);
 return tx(async t=>{
 await verifyActor(t,c,true);
 const m=await t.membership.findFirst({where:{id,orgId:c.orgId}});
 if(!m||m.role==="OWNER"||m.userId===c.actorId)throw Error("Cannot modify this membership");
 await t.membership.update({where:{id:m.id},data:{role,active}});
 await t.session.deleteMany({where:{orgId:c.orgId,userId:m.userId}});
 await t.audit.create({data:{orgId:c.orgId,actorId:c.actorId,action:active?"STAFF_UPDATED":"STAFF_DISABLED",entityId:id}});
 });
}
export async function changePassword(c:Context,current:string,newPassword:string){
 const newHash=hashPassword(newPassword);
 return tx(async t=>{
 await verifyActor(t,c);
 const u=await t.user.findUniqueOrThrow({where:{id:c.actorId}});
 if(!verifyPassword(current,u.passwordHash))throw Error("Current password is incorrect");
 await t.user.update({where:{id:u.id},data:{passwordHash:newHash}});
 await t.session.deleteMany({where:{userId:u.id}});
 await t.audit.create({data:{orgId:c.orgId,actorId:c.actorId,action:"PASSWORD_CHANGED",entityId:u.id}});
 });
}
export async function updateSettings(c:Context,name:string,taxBps:number){
 name=z.string().trim().min(2).max(120).parse(name);taxBps=z.number().int().min(0).max(10000).parse(taxBps);
 return tx(async t=>{await verifyActor(t,c,true);await t.organization.update({where:{id:c.orgId},data:{name,taxBps}});await t.audit.create({data:{orgId:c.orgId,actorId:c.actorId,action:"SETTINGS_UPDATED",entityId:c.orgId}})});
}
