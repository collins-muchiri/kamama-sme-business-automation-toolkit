import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { existsSync,readdirSync,readFileSync } from "node:fs";
import { isAbsolute,resolve } from "node:path";
export function migrateSqlite(url:string){
 const name=url.slice(5);
 if(!url.startsWith("file:")||!name||name.includes("?")||name===":memory:")throw Error("Use a persistent file: path without URI options");
 const path=isAbsolute(name)?name:resolve("prisma/sqlite",name);
 const existed=existsSync(path),conn=new DatabaseSync(path);
 try{
 conn.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;");
 const ledger=conn.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='_kamama_migrations'").get();
 if(existed&&!ledger&&conn.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get())throw Error("Existing SQLite database has no Kamama migration ledger. Back up and use a fresh database or obtain a reviewed migration.");
 conn.exec("CREATE TABLE IF NOT EXISTS _kamama_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, appliedAt TEXT NOT NULL)");
 for(const directory of readdirSync("prisma/sqlite/migrations",{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort()){
 const sql=readFileSync("prisma/sqlite/migrations/"+directory+"/migration.sql","utf8");
 const checksum=createHash("sha256").update(sql).digest("hex");
 conn.exec("BEGIN IMMEDIATE");
 try{
 const applied=conn.prepare("SELECT checksum FROM _kamama_migrations WHERE name=?").get(directory);
 if(applied){if(applied.checksum!==checksum)throw Error("Applied migration checksum changed: "+directory)}
 else{conn.exec(sql);conn.prepare("INSERT INTO _kamama_migrations VALUES (?,?,?)").run(directory,checksum,new Date().toISOString());}
 conn.exec("COMMIT");
 }catch(e){conn.exec("ROLLBACK");throw e}
 }
 console.log("SQLite migrations applied:",path);
 }finally{conn.close()}
}
