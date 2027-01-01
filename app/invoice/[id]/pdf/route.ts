import { requireSession } from "@/src/auth/session";
import { db } from "@/src/db/client";
import { fmt,lineTotal } from "@/src/domain/money";
import { PDFDocument,StandardFonts,rgb } from "pdf-lib";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const c=await requireSession(),{id}=await params;
 const i=await db.invoice.findUnique({where:{orgId_id:{orgId:c.orgId,id}},include:{quote:{include:{customer:true,lines:true}}}});
 if(!i)return new Response("Not found",{status:404});
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 let page=doc.addPage([595,842]),y=790;
 function write(s:string,size=11,emph=false){const safe=s.normalize("NFKD").replace(/[^\x20-\x7E]/g,"?");for(const chunk of safe.match(/.{1,76}/g)??[""]){if(y<55){page=doc.addPage([595,842]);y=790}page.drawText(chunk,{x:42,y,size,font:emph?bold:font,color:rgb(.10,.19,.23)});y-=size+7}}
 write(c.org.name,21,true);write("Internal invoice record",17,true);write("Reference: "+i.number);write("Customer: "+i.quote.customer.name);write("Issued: "+i.issuedAt.toISOString().slice(0,10));write("Due: "+i.dueAt.toISOString().slice(0,10));y-=10;
 for(const l of i.quote.lines){write(l.description,12,true);write(fmt(l.quantity,3)+" x "+i.currency+" "+fmt(l.unitPrice));write("Line total: "+i.currency+" "+fmt(lineTotal(l)));}
 write("Billed: "+i.currency+" "+fmt(i.total),15,true);write("Received: "+i.currency+" "+fmt(i.paid));write("Outstanding: "+i.currency+" "+fmt(i.total-i.paid),15,true);write("Internal record only. Not a certified fiscal invoice.");if(c.org.demo)write("DEMO - fictional data.");
 return new Response(new Uint8Array(await doc.save()),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+i.number+'.pdf"',"Cache-Control":"private, no-store"}});
}
