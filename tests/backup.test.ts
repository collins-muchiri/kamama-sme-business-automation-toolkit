import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp,rm,readFile,writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createBackup,restoreBackup } from "../src/db/backup";
test("encrypted SQLite snapshot restores rows and refuses invalid credentials, tampering and overwrite",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"backup-test-")),source=join(dir,"source.db"),snapshot=join(dir,"snapshot.kbackup"),out=join(dir,"restored.db"),pass="synthetic-long-backup-passphrase";
 try{
  const d=new DatabaseSync(source);d.exec("CREATE TABLE records (name TEXT); INSERT INTO records VALUES ('synthetic confidential record')");d.close();
  await createBackup(source,snapshot,pass);
  assert.equal((await readFile(snapshot)).includes(Buffer.from("synthetic confidential record")),false);
  await assert.rejects(restoreBackup(snapshot,out,"wrong-password-long-enough"));
  await restoreBackup(snapshot,out,pass);
  const restored=new DatabaseSync(out,{readOnly:true});assert.equal(restored.prepare("SELECT name FROM records").get()?.name,"synthetic confidential record");restored.close();
  await assert.rejects(restoreBackup(snapshot,out,pass));
  const bytes=await readFile(snapshot);bytes[bytes.length-1]^=1;await writeFile(snapshot,bytes);
  await assert.rejects(restoreBackup(snapshot,join(dir,"tampered.db"),pass));
 }finally{await rm(dir,{recursive:true,force:true})}
});
