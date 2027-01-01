import "dotenv/config";
import { db } from "../src/db/client";
import { sweep } from "../src/automation/sweep";
const once=process.argv.includes("--once");
try{do {console.log("Internal reminder sweep",await sweep());if(!once)await new Promise(r=>setTimeout(r,60000));}while(!once)}
finally{await db.$disconnect()}
