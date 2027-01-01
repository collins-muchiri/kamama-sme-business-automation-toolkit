import { db } from "../db/client";
export async function sweep(now=new Date()){
 await db.loginThrottle.deleteMany({where:{windowUntil:{lte:now}}});
 const expired=await db.quote.findMany({where:{status:"SENT",validUntil:{lte:now}},select:{orgId:true,id:true}});
 for(const q of expired)await db.$transaction(async t=>{
 const changed=await t.quote.updateMany({where:{orgId:q.orgId,id:q.id,status:"SENT",validUntil:{lte:now}},data:{status:"EXPIRED"}});
 if(changed.count)await t.reminder.updateMany({where:{orgId:q.orgId,kind:"QUOTE",subjectId:q.id},data:{status:"RESOLVED"}});
 });
 const tracked=await db.item.findMany({where:{tracked:true}});
 for(const item of tracked){if(item.stock<=item.threshold)await db.reminder.upsert({where:{orgId_key:{orgId:item.orgId,key:"stock:"+item.id}},create:{orgId:item.orgId,key:"stock:"+item.id,kind:"STOCK",subjectId:item.id,title:"Low stock: "+item.name,dueAt:now},update:{status:"OPEN"}});}
 return {expired:expired.length,tracked:tracked.length};
}
