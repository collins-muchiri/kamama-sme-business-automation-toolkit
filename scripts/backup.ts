import "dotenv/config";
import { createBackup, restoreBackup } from "../src/db/backup";
const [operation,source,destination]=process.argv.slice(2);
const passphrase=process.env.BACKUP_PASSPHRASE??"";
if(!source||!destination||!["create","restore"].includes(operation))throw Error("Usage: backup:create|backup:restore -- SOURCE DESTINATION");
if(operation==="create")await createBackup(source,destination,passphrase);
else await restoreBackup(source,destination,passphrase);
console.log("Verified output created:",destination);
