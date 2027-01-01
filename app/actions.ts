"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/db/client";
import { login,logout,requireSession } from "@/src/auth/session";
import { money,quantity } from "@/src/domain/money";
import * as service from "@/src/domain/service";
import * as admin from "@/src/domain/admin";
const value=(f:FormData,k:string,max=200)=>z.string().trim().min(1).max(max).parse(f.get(k));
const optional=(f:FormData,k:string,max=200)=>z.string().trim().max(max).parse(f.get(k)??"");
const date=(f:FormData,k:string)=>{const raw=value(f,k,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))throw Error("Invalid date");const d=new Date(raw+"T20:59:59Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==raw)throw Error("Invalid date");return d};
const discount=(f:FormData)=>z.coerce.number().int().min(0).max(10000).parse(f.get("discount")||0);
export async function signIn(f:FormData){let ok=false;try{ok=await login(z.email().max(200).parse(f.get("email")),z.string().min(1).max(256).parse(f.get("password")))}catch{}redirect(ok?"/":"/login?error=1")}
export async function signOut(){await logout();redirect("/login")}
export async function mutate(f:FormData){
 const c=await requireSession();const kind=value(f,"kind");let error="";
 try{
 switch(kind){
 case "enquiry":await service.addEnquiry(c,{name:value(f,"name"),email:optional(f,"email"),phone:optional(f,"phone"),subject:value(f,"subject"),details:optional(f,"details",2000),source:value(f,"source"),extra:optional(f,"extra"),due:date(f,"due")});break;
 case "stage":await service.updateEnquiry(c,value(f,"id"),value(f,"stage"));break;
 case "item":await service.addItem(c,{sku:value(f,"sku"),name:value(f,"name"),unit:value(f,"unit"),price:money(value(f,"price")),tracked:f.get("tracked")==="on",threshold:quantity(optional(f,"threshold")||"0")});break;
 case "quote":await service.createQuote(c,{enquiryId:value(f,"enquiryId"),itemId:value(f,"itemId"),quantity:quantity(value(f,"quantity")),discountBps:discount(f),validUntil:date(f,"validUntil")});break;
 case "line":await service.addQuoteLine(c,value(f,"id"),value(f,"itemId"),quantity(value(f,"quantity")),discount(f));break;
 case "quote-status":await service.quoteTransition(c,value(f,"id"),value(f,"status"),optional(f,"evidence",500));break;
 case "invoice":await service.issueInvoice(c,value(f,"id"),date(f,"due"));break;
 case "payment":await service.recordPayment(c,{invoiceId:value(f,"id"),amount:money(value(f,"amount")),method:z.enum(["CASH","BANK","MOBILE_MONEY"]).parse(f.get("method")),reference:value(f,"reference")});break;
 case "reverse":await service.reversePayment(c,value(f,"id"));break;
 case "stock":{const qty=quantity(value(f,"quantity"));await service.moveStock(c,{itemId:value(f,"id"),quantity:value(f,"direction")==="OUT"?-qty:qty,reason:value(f,"reason"),reference:value(f,"reference")});break;}
 case "reminder":if(!["OWNER","SALES","INVENTORY"].includes(c.role))throw Error("Not authorized");await db.reminder.updateMany({where:{orgId:c.orgId,id:value(f,"id"),kind:"ENQUIRY",status:"OPEN"},data:{status:"RESOLVED"}});break;
 default:throw Error("Unknown operation");
 }
 }catch(e){error=e instanceof Error&&!e.message.includes("Prisma")&&!e.message.includes("Invalid `")?e.message.slice(0,220):"Operation could not be completed. Check for duplicate references or invalid records."}
 revalidatePath("/");redirect(error?"/?error="+encodeURIComponent(error):"/?saved=1");
}

export async function manage(f:FormData){
 const c=await requireSession();let error="",changedPassword=false;
 try{
  const kind=value(f,"kind");
  if(kind==="create")await admin.createStaff(c,value(f,"email"),z.string().min(14).max(256).parse(f.get("password")),value(f,"role"));
  else if(kind==="staff")await admin.changeStaff(c,value(f,"id"),value(f,"role"),value(f,"active")==="yes");
  else if(kind==="settings")await admin.updateSettings(c,value(f,"name",120),z.coerce.number().int().min(0).max(10000).parse(f.get("tax")));
  else if(kind==="password"){await admin.changePassword(c,z.string().min(1).max(256).parse(f.get("current")),z.string().min(14).max(256).parse(f.get("password")));changedPassword=true;}
  else throw Error("Unknown operation");
 }catch(e){error=e instanceof Error&&!e.message.includes("Prisma")&&!e.message.includes("Invalid `")?e.message.slice(0,180):"Operation failed. Review the entered details."}
 revalidatePath("/settings");revalidatePath("/");
 if(changedPassword){await logout();redirect("/login")}
 redirect(error?"/settings?error="+encodeURIComponent(error):"/settings?saved=1");
}
