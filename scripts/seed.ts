import "dotenv/config";
import { db } from "../src/db/client";
import { getPreset } from "../src/industries/presets";
import { money,quantity,total } from "../src/domain/money";
const requested=process.argv.find(a=>a.startsWith("--industry="))?.split("=")[1]??process.env.INDUSTRY??"hardware";
const preset=getPreset(requested);
const email=process.env.ADMIN_EMAIL?.trim().toLowerCase();
if(!email)throw Error("Set ADMIN_EMAIL for the existing demo owner");
try{
 const user=await db.user.findUniqueOrThrow({where:{email},include:{memberships:{include:{org:true}}}});
 const membership=user.memberships.find(m=>m.org.demo&&m.org.industry===requested);
 if(!membership)throw Error("Seed only a demo organization initialized with the matching industry.");
 const orgId=membership.orgId,key="DEMO-"+preset.sku;
 await db.$transaction(async t=>{
 if(await t.item.findUnique({where:{orgId_sku:{orgId,sku:preset.sku}}}))return;
 const customer=await t.customer.create({data:{orgId,name:"Demo Customer "+preset.label,email:"demo@example.invalid"}});
 const enquiry=await t.enquiry.create({data:{orgId,customerId:customer.id,subject:"Sample "+preset.label+" enquiry",details:"Synthetic sample only",source:"Demo",stage:"WON",nextActionAt:new Date()}});
 const item=await t.item.create({data:{orgId,sku:preset.sku,name:preset.item,unit:"each",price:money(preset.price),tracked:preset.tracked,stock:preset.tracked?3000n:0n,threshold:preset.tracked?5000n:0n}});
 const line={description:item.name,quantity:quantity(preset.qty),unitPrice:item.price,discountBps:0,taxBps:0};
 const quote=await t.quote.create({data:{orgId,customerId:customer.id,enquiryId:enquiry.id,number:key+"-Q",currency:"KES",status:"ACCEPTED",acceptanceEvidence:"Synthetic acceptance",validUntil:new Date(Date.now()+86400000*14),lines:{create:line}}});
 const amount=total([line]),paid=amount/2n;
 const inv=await t.invoice.create({data:{orgId,quoteId:quote.id,number:key+"-INV",currency:"KES",total:amount,paid,dueAt:new Date(Date.now()+86400000*7)}});
 await t.payment.create({data:{orgId,invoiceId:inv.id,amount:paid,method:"CASH",reference:key+"-PAY"}});
 await t.reminder.create({data:{orgId,key:"invoice:"+inv.id,kind:"INVOICE",subjectId:inv.id,title:"Demo payment follow-up",dueAt:inv.dueAt}});
 if(item.tracked){await t.stockMovement.create({data:{orgId,itemId:item.id,quantity:3000n,reason:"Demo opening balance",reference:key+"-STOCK"}});await t.reminder.create({data:{orgId,key:"stock:"+item.id,kind:"STOCK",subjectId:item.id,title:"Low stock: "+item.name,dueAt:new Date()}})}
 });console.log("Demo records available; repeat execution does not duplicate seed records.");
}finally{await db.$disconnect()}
