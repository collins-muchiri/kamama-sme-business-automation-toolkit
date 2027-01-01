import "dotenv/config";
import { spawnSync } from "node:child_process";
const provider=process.env.DATABASE_PROVIDER??"sqlite";
if(!["sqlite","postgres"].includes(provider))throw Error("DATABASE_PROVIDER must be sqlite or postgres");
const url=process.env.DATABASE_URL??"";
if(provider==="sqlite"?!url.startsWith("file:"):!/^postgres(ql)?:\/\//.test(url))throw Error("DATABASE_URL does not match provider");
const operation=process.argv[2];
if(!["generate","deploy"].includes(operation))throw Error("Choose generate or deploy");
if(operation==="deploy"&&provider==="sqlite"){const {migrateSqlite}=await import("./sqlite-migrate");migrateSqlite(url);process.exit(0)}
const args=operation==="generate"?["generate"]:["migrate","deploy"];
const result=spawnSync(process.execPath,["node_modules/prisma/build/index.js",...args,"--schema","prisma/"+provider+"/schema.prisma"],{stdio:"inherit"});
if(result.status!==0)process.exit(result.status??1);
