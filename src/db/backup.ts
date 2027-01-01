import { DatabaseSync,backup } from "node:sqlite";
import { randomBytes,scryptSync,createCipheriv,createDecipheriv } from "node:crypto";
import { mkdtemp,readFile,writeFile,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const magic=Buffer.from("KAMAMA-BACKUP-1\n");
function derive(passphrase:string,salt:Buffer){if(passphrase.length<20)throw Error("Backup passphrase must be at least 20 characters");return scryptSync(passphrase,salt,32)}
function validate(path:string){const db=new DatabaseSync(path,{readOnly:true});try{const rows=db.prepare("PRAGMA integrity_check").all();if(rows.length!==1||Object.values(rows[0])[0]!=="ok")throw Error("SQLite integrity check failed");}finally{db.close()}}
export async function createBackup(source:string,destination:string,passphrase:string){
 const salt=randomBytes(16),iv=randomBytes(12),key=derive(passphrase,salt);
 const dir=await mkdtemp(join(tmpdir(),"kamama-backup-"));
 try{
  const path=join(dir,"snapshot.db"),db=new DatabaseSync(source,{readOnly:true});try{await backup(db,path)}finally{db.close()}
  validate(path);
  const cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(magic);
  const encrypted=Buffer.concat([cipher.update(await readFile(path)),cipher.final()]);
  await writeFile(destination,Buffer.concat([magic,salt,iv,cipher.getAuthTag(),encrypted]),{flag:"wx",mode:0o600});
 }finally{await rm(dir,{recursive:true,force:true})}
}
export async function restoreBackup(source:string,destination:string,passphrase:string){
 const data=await readFile(source),offset=magic.length;
 if(!data.subarray(0,offset).equals(magic)||data.length<=offset+44)throw Error("Invalid backup format");
 const key=derive(passphrase,data.subarray(offset,offset+16));
 const decipher=createDecipheriv("aes-256-gcm",key,data.subarray(offset+16,offset+28));decipher.setAAD(magic);decipher.setAuthTag(data.subarray(offset+28,offset+44));
 const plain=Buffer.concat([decipher.update(data.subarray(offset+44)),decipher.final()]);
 const dir=await mkdtemp(join(tmpdir(),"kamama-restore-"));
 try{const path=join(dir,"restore.db");await writeFile(path,plain,{mode:0o600});validate(path);await writeFile(destination,plain,{flag:"wx",mode:0o600})}finally{await rm(dir,{recursive:true,force:true})}
}
