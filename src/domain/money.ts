export const SCALE=1000n;
export function parseDecimal(raw:string, places:number):bigint {
  const v=raw.trim();
  if(!/^\d{1,12}(\.\d+)?$/.test(v)) throw Error("Enter a non-negative decimal number");
  const [whole,fraction=""]=v.split(".");
  if(fraction.length>places) throw Error("Too many decimal places");
  return BigInt(whole)*10n**BigInt(places)+BigInt(fraction.padEnd(places,"0")||"0");
}
export const money=(raw:string)=>parseDecimal(raw,2);
export const quantity=(raw:string)=>parseDecimal(raw,3);
export function fmt(v:bigint,places=2):string {
  const neg=v<0n; const n=neg?-v:v; const factor=10n**BigInt(places);
  return (neg?"-":"")+(n/factor).toString()+"."+(n%factor).toString().padStart(places,"0");
}
function round(n:bigint,d:bigint){return (n+d/2n)/d}
export function lineTotal(line:{quantity:bigint;unitPrice:bigint;discountBps:number;taxBps:number}){
  const {quantity:q,unitPrice:p,discountBps:d,taxBps:t}=line;
  if(q<=0n||p<0n||!Number.isInteger(d)||!Number.isInteger(t)||d<0||d>10000||t<0||t>10000) throw Error("Invalid line values");
  const net=round(round(q*p,SCALE)*BigInt(10000-d),10000n);
  return net+round(net*BigInt(t),10000n);
}
export function total(lines:Parameters<typeof lineTotal>[0][]):bigint{return lines.reduce((s,l)=>s+lineTotal(l),0n)}
export const MAX_AMOUNT=99999999999999n;
export function positive(amount:bigint){if(amount<=0n||amount>MAX_AMOUNT)throw Error("Amount out of range");return amount}
