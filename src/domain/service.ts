import { db } from "../db/client";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { positive,total,MAX_AMOUNT } from "./money";
import type { Context } from "../auth/session";
type Tx=Prisma.TransactionClient;
const tx=<T>(f:(t:Tx)=>Promise<T>)=>db.$transaction(f,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
function permit(c:Context,...roles:string[]){if(!roles.includes(c.role))throw Error("Not authorized")}
const sales=(c:Context)=>permit(c,"OWNER","SALES");
const audit=(t:Tx,c:Context,action:string,entityId:string)=>t.audit.create({data:{orgId:c.orgId,actorId:c.actorId,action,entityId}});
const code=(prefix:string)=>prefix+"-"+randomUUID().slice(0,12).toUpperCase();
export async function addEnquiry(c:Context,d:{name:string;email?:string;phone?:string;subject:string;details:string;source:string;extra:string;due:Date}){
 sales(c);return tx(async t=>{
 const customer=await t.customer.create({data:{orgId:c.orgId,name:d.name,email:d.email||null,phone:d.phone||null}});
 const enquiry=await t.enquiry.create({data:{orgId:c.orgId,customerId:customer.id,subject:d.subject,details:d.details,source:d.source,extra:JSON.stringify({detail:d.extra}),nextActionAt:d.due}});
 await t.reminder.create({data:{orgId:c.orgId,key:"enquiry:"+enquiry.id,kind:"ENQUIRY",subjectId:enquiry.id,title:"Follow up on "+enquiry.subject,dueAt:d.due}});
 await audit(t,c,"ENQUIRY_CREATED",enquiry.id);return enquiry;
 });
}
export async function updateEnquiry(c:Context,id:string,stage:string){
 sales(c);return tx(async t=>{const e=await t.enquiry.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id}}});
 const transitions:Record<string,string[]>={NEW:["QUALIFIED","LOST"],QUALIFIED:["QUOTE_SENT","LOST"],QUOTE_SENT:["WON","LOST"],WON:[],LOST:[]};
 if(!transitions[e.stage]?.includes(stage))throw Error("Invalid enquiry transition");
 await t.enquiry.update({where:{orgId_id:{orgId:c.orgId,id}},data:{stage}});
 if(["WON","LOST"].includes(stage))await t.reminder.updateMany({where:{orgId:c.orgId,kind:"ENQUIRY",subjectId:id},data:{status:"RESOLVED"}});
 await audit(t,c,"ENQUIRY_"+stage,id);
 });
}
export async function addItem(c:Context,d:{sku:string;name:string;unit:string;price:bigint;tracked:boolean;threshold:bigint}){
 permit(c,"OWNER","INVENTORY");if(d.price<0n||d.price>MAX_AMOUNT||d.threshold<0n||d.threshold>MAX_AMOUNT)throw Error("Invalid catalogue values");
 return tx(async t=>{const v=await t.item.create({data:{orgId:c.orgId,...d}});await audit(t,c,"ITEM_CREATED",v.id);return v;});
}
export async function createQuote(c:Context,d:{enquiryId:string;itemId:string;quantity:bigint;discountBps:number;validUntil:Date}){
 sales(c);return tx(async t=>{
 const e=await t.enquiry.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id:d.enquiryId}}});
 if(["WON","LOST"].includes(e.stage))throw Error("Enquiry is closed");
 const item=await t.item.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id:d.itemId}}});
 const org=await t.organization.findUniqueOrThrow({where:{id:c.orgId}});
 if(d.validUntil<=new Date())throw Error("Validity must be in the future");
 const line={description:item.name,quantity:positive(d.quantity),unitPrice:item.price,discountBps:d.discountBps,taxBps:org.taxBps};
 positive(total([line]));
 const q=await t.quote.create({data:{orgId:c.orgId,customerId:e.customerId,enquiryId:e.id,number:code("Q"),currency:org.currency,validUntil:d.validUntil,lines:{create:line}}});
 await audit(t,c,"QUOTE_CREATED",q.id);return q;
 });
}
export async function addQuoteLine(c:Context,id:string,itemId:string,qty:bigint,discountBps:number){
 sales(c);return tx(async t=>{const q=await t.quote.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id}},include:{lines:true}});
 if(q.status!=="DRAFT")throw Error("Only draft quotations can change");
 const item=await t.item.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id:itemId}}});const org=await t.organization.findUniqueOrThrow({where:{id:c.orgId}});
 const line={description:item.name,quantity:positive(qty),unitPrice:item.price,discountBps,taxBps:org.taxBps};
 positive(total([...q.lines,line]));await t.quoteLine.create({data:{orgId:c.orgId,quoteId:id,...line}});await audit(t,c,"QUOTE_LINE_ADDED",id);
 });
}
export async function quoteTransition(c:Context,id:string,status:string,evidence?:string){
 sales(c);return tx(async t=>{const q=await t.quote.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id}},include:{lines:true}});
 const allowed:Record<string,string[]>={DRAFT:["SENT"],SENT:["ACCEPTED","REJECTED"],ACCEPTED:[],REJECTED:[],EXPIRED:[]};
 if(!allowed[q.status]?.includes(status)||q.validUntil<=new Date())throw Error("Invalid or expired quotation transition");
 if(status==="ACCEPTED"&&!evidence?.trim())throw Error("Acceptance evidence is required");
 positive(total(q.lines));
 await t.quote.update({where:{orgId_id:{orgId:c.orgId,id}},data:{status,acceptanceEvidence:status==="ACCEPTED"?evidence:undefined}});
 if(status==="SENT"){
 await t.reminder.upsert({where:{orgId_key:{orgId:c.orgId,key:"quote:"+id}},create:{orgId:c.orgId,key:"quote:"+id,kind:"QUOTE",subjectId:id,title:"Quote expires soon: "+q.number,dueAt:new Date(q.validUntil.getTime()-86400000)},update:{status:"OPEN"}});
 if(q.enquiryId)await t.enquiry.updateMany({where:{orgId:c.orgId,id:q.enquiryId,stage:{in:["NEW","QUALIFIED"]}},data:{stage:"QUOTE_SENT"}});
 }else await t.reminder.updateMany({where:{orgId:c.orgId,kind:"QUOTE",subjectId:id},data:{status:"RESOLVED"}});
 await audit(t,c,"QUOTE_"+status,id);
 });
}
export async function issueInvoice(c:Context,id:string,dueAt:Date){
 sales(c);return tx(async t=>{const q=await t.quote.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id}},include:{lines:true,invoice:true}});
 if(q.invoice)return q.invoice;if(q.status!=="ACCEPTED")throw Error("Accept a quotation first");
 if(dueAt<=new Date())throw Error("Due date must be in the future");
 const i=await t.invoice.create({data:{orgId:c.orgId,quoteId:q.id,number:code("INV"),currency:q.currency,total:positive(total(q.lines)),dueAt}});
 await t.reminder.create({data:{orgId:c.orgId,key:"invoice:"+i.id,kind:"INVOICE",subjectId:i.id,title:"Invoice payment due: "+i.number,dueAt}});
 if(q.enquiryId){await t.enquiry.updateMany({where:{orgId:c.orgId,id:q.enquiryId,stage:{in:["NEW","QUALIFIED","QUOTE_SENT"]}},data:{stage:"WON"}});await t.reminder.updateMany({where:{orgId:c.orgId,kind:"ENQUIRY",subjectId:q.enquiryId},data:{status:"RESOLVED"}});}
 await audit(t,c,"INVOICE_ISSUED",i.id);return i;
 });
}
export async function recordPayment(c:Context,d:{invoiceId:string;amount:bigint;method:string;reference:string}){
 sales(c);positive(d.amount);return tx(async t=>{const i=await t.invoice.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id:d.invoiceId}}});
 if(d.amount>i.total-i.paid)throw Error("Payment exceeds balance");
 const p=await t.payment.create({data:{orgId:c.orgId,...d}});
 const paid=i.paid+d.amount;
 await t.invoice.update({where:{orgId_id:{orgId:c.orgId,id:i.id}},data:{paid}});
 if(paid===i.total)await t.reminder.updateMany({where:{orgId:c.orgId,kind:"INVOICE",subjectId:i.id},data:{status:"RESOLVED"}});
 await audit(t,c,"PAYMENT_RECORDED",p.id);return p;
 });
}
export async function reversePayment(c:Context,id:string){
 permit(c,"OWNER");return tx(async t=>{const p=await t.payment.findFirstOrThrow({where:{orgId:c.orgId,id}});if(p.reversedAt)throw Error("Already reversed");
 await t.payment.update({where:{id:p.id},data:{reversedAt:new Date()}});
 await t.invoice.update({where:{orgId_id:{orgId:c.orgId,id:p.invoiceId}},data:{paid:{decrement:p.amount}}});
 await t.reminder.updateMany({where:{orgId:c.orgId,subjectId:p.invoiceId,kind:"INVOICE"},data:{status:"OPEN"}});
 await audit(t,c,"PAYMENT_REVERSED",p.id);
 });
}
export async function moveStock(c:Context,d:{itemId:string;quantity:bigint;reason:string;reference:string}){
 permit(c,"OWNER","INVENTORY");positive(d.quantity<0n?-d.quantity:d.quantity);
 return tx(async t=>{const item=await t.item.findUniqueOrThrow({where:{orgId_id:{orgId:c.orgId,id:d.itemId}}});if(!item.tracked)throw Error("Not a stock item");
 const updated=await t.item.updateMany({where:{orgId:c.orgId,id:item.id,stock:{gte:d.quantity<0n?-d.quantity:0n,lte:d.quantity>0n?MAX_AMOUNT-d.quantity:MAX_AMOUNT}},data:{stock:{increment:d.quantity}}});
 if(updated.count!==1)throw Error("Insufficient stock or invalid balance");
 const m=await t.stockMovement.create({data:{orgId:c.orgId,...d}});
 const newStock=item.stock+d.quantity;
 if(newStock<=item.threshold)await t.reminder.upsert({where:{orgId_key:{orgId:c.orgId,key:"stock:"+item.id}},create:{orgId:c.orgId,key:"stock:"+item.id,kind:"STOCK",subjectId:item.id,title:"Low stock: "+item.name,dueAt:new Date()},update:{status:"OPEN",dueAt:new Date()}});
 else await t.reminder.updateMany({where:{orgId:c.orgId,key:"stock:"+item.id},data:{status:"RESOLVED"}});
 await audit(t,c,"STOCK_MOVED",m.id);return m;
 });
}
