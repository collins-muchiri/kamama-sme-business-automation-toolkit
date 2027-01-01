import { requireSession } from "@/src/auth/session";
import { db } from "@/src/db/client";
import { csv } from "@/src/domain/csv";
import { fmt } from "@/src/domain/money";
export async function GET(_request:Request,{params}:{params:Promise<{kind:string}>}){
 const c=await requireSession(),{kind}=await params,orgId=c.orgId;let rows:unknown[][];
 if(kind==="enquiries"){
 const items=await db.enquiry.findMany({where:{orgId},include:{customer:true},orderBy:{createdAt:"desc"},take:10000});
 rows=[["Reference","Customer","Request","Stage","Source","Next action UTC"],...items.map(e=>[e.id,e.customer.name,e.subject,e.stage,e.source,e.nextActionAt.toISOString()])];
 }else if(kind==="invoices"){
 const items=await db.invoice.findMany({where:{orgId},include:{quote:{include:{customer:true}}},orderBy:{issuedAt:"desc"},take:10000});
 rows=[["Invoice","Customer","Currency","Billed","Received","Outstanding","Due UTC"],...items.map(i=>[i.number,i.quote.customer.name,i.currency,fmt(i.total),fmt(i.paid),fmt(i.total-i.paid),i.dueAt.toISOString()])];
 }else if(kind==="inventory"){
 const items=await db.item.findMany({where:{orgId},orderBy:{sku:"asc"},take:10000});
 rows=[["SKU","Item","Unit","Tracked stock","Quantity","Threshold","Low stock"],...items.map(i=>[i.sku,i.name,i.unit,i.tracked,fmt(i.stock,3),fmt(i.threshold,3),i.tracked&&i.stock<=i.threshold])];
 }else return new Response("Not found",{status:404});
 return new Response(csv(rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="'+kind+'-report.csv"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
