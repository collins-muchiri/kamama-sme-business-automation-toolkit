import { requireSession } from "@/src/auth/session";
import { db } from "@/src/db/client";
import { getPreset } from "@/src/industries/presets";
import { fmt,total,lineTotal } from "@/src/domain/money";
import { PDFDocument,StandardFonts,rgb } from "pdf-lib";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const c=await requireSession();const {id}=await params;
 const q=await db.quote.findUnique({where:{orgId_id:{orgId:c.orgId,id}},include:{lines:true,customer:true}});
 if(!q)return new Response("Not found",{status:404});
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 let page=pdf.addPage([595,842]),y=790;
 const clean=(s:string)=>s.normalize("NFKD").replace(/[^\x20-\x7E]/g,"?");
 function write(s:string,size=11,emph=false){
 for(const chunk of clean(s).match(/.{1,86}/g)??[""]){if(y<55){page=pdf.addPage([595,842]);y=790;}page.drawText(chunk,{x:42,y,size,font:emph?bold:font,color:rgb(.10,.19,.23)});y-=size+7;}
 }
 write(c.org.name,21,true);write(getPreset(c.org.industry).template,17,true);write(q.number+" | "+q.status);write("Customer: "+q.customer.name);write("Valid until: "+q.validUntil.toISOString().slice(0,10));y-=15;
 for(const l of q.lines){write(l.description,12,true);write(fmt(l.quantity,3)+" x "+q.currency+" "+fmt(l.unitPrice)+" | Discount "+(l.discountBps/100)+"% | Tax "+(l.taxBps/100)+"%");write("Line total: "+q.currency+" "+fmt(lineTotal(l)));}
 y-=12;write("Total: "+q.currency+" "+fmt(total(q.lines)),16,true);write("Quotation only. Not a tax invoice.");if(c.org.demo)write("DEMO - fictional data.");
 const bytes=await pdf.save();return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+q.number+'.pdf"',"Cache-Control":"private, no-store"}});
}
