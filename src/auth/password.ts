import { randomBytes,scryptSync,timingSafeEqual,createHash } from "node:crypto";
export function hashPassword(password:string){if(password.length<14||password.length>256)throw Error("Password needs 14–256 characters");const salt=randomBytes(16).toString("hex");return salt+":"+scryptSync(password,salt,64).toString("hex")}
export function verifyPassword(password:string,encoded:string){if(password.length>256)return false;const [salt,hash]=encoded.split(":");if(!salt||!hash)return false;const expected=Buffer.from(hash,"hex");const actual=scryptSync(password,salt,64);return expected.length===actual.length&&timingSafeEqual(actual,expected)}
export const tokenHash=(token:string)=>createHash("sha256").update(token).digest("hex");
