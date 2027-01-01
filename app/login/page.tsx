import { signIn } from "../actions";
import { session } from "@/src/auth/session";
import { redirect } from "next/navigation";
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 if(await session())redirect("/");
 return <main className="login"><div className="panel"><div className="brand">K<span>amama</span></div><h1>Business workspace</h1><p>Sign in with your administrator or staff account.</p>{(await searchParams).error&&<p className="error" role="alert">Invalid sign-in details.</p>}<form action={signIn}><label>Email<input name="email" type="email" autoComplete="username" required/></label><label>Password<input name="password" type="password" autoComplete="current-password" required/></label><button>Sign in</button></form></div></main>
}
