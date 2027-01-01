export const presets={
hardware:{label:"Hardware",item:"Roofing sheet",template:"Material supply quotation",price:1250,quantity:10,tracked:true,request:"Roofing materials"},
"real-estate":{label:"Real estate",item:"Property advisory service",template:"Property service proposal",price:4000,quantity:1,tracked:false,request:"Property viewing"},
education:{label:"Schools",item:"Training programme",template:"Programme service proposal",price:8000,quantity:1,tracked:false,request:"Programme enrolment"},
distribution:{label:"Distribution",item:"Supply carton",template:"Wholesale quotation",price:900,quantity:20,tracked:true,request:"Wholesale supplies"},
services:{label:"Professional services",item:"Reporting setup",template:"Service proposal",price:15000,quantity:1,tracked:false,request:"Reporting automation"},
retail:{label:"Retail",item:"Household goods pack",template:"Product quotation",price:600,quantity:5,tracked:true,request:"Bulk order"}
};
export function initial(industry){if(!Object.hasOwn(presets,industry))throw Error("Unknown demo");return {industry,enquiries:1,quote:null,invoice:null,payments:[],stock:20}}
export function makeQuote(qty,price,discount){if(!Number.isInteger(qty)||qty<1||qty>1000||!Number.isFinite(price)||price<1||price>1000000||!Number.isInteger(discount)||discount<0||discount>=100)throw Error("Enter a valid quantity, price and discount below 100%.");const cents=Math.round(price*100);return {qty,cents,discount,total:Math.round(qty*cents*(100-discount)/100),accepted:false}}
export function acceptQuote(s){if(!s.quote||s.invoice)throw Error("Create a quote first.");s.quote.accepted=true}
export function issue(s){if(!s.quote?.accepted||s.invoice)throw Error("Accept the quotation first.");s.invoice={total:s.quote.total,paid:0}}
export function payment(s,amount){const cents=Math.round(amount*100);if(!s.invoice||!Number.isFinite(amount)||cents<=0||cents>s.invoice.total-s.invoice.paid)throw Error("Payment must be positive and no more than the remaining balance.");s.invoice.paid+=cents;s.payments.push(cents)}
export function move(s,qty,direction){if(!presets[s.industry].tracked||!Number.isInteger(qty)||qty<1||qty>1000||![1,-1].includes(direction)||s.stock+qty*direction<0)throw Error("Invalid movement or insufficient stock.");s.stock+=qty*direction}
export function reminders(s){return [s.enquiries>0&&!s.invoice?"Follow up on sample enquiry":null,s.quote&&!s.quote.accepted?"Confirm quotation decision":null,s.invoice&&s.invoice.paid<s.invoice.total?"Follow up on outstanding invoice":null,presets[s.industry].tracked&&s.stock<=5?"Low stock: replenish "+presets[s.industry].item:null].filter(Boolean)}
