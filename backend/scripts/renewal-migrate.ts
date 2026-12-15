/** Apply versioned renewal migrations; reject table/database deletion and truncation. */
import mysql from 'mysql2/promise';
import {readFileSync,readdirSync} from 'node:fs';
import {isRenewalMigration,renewalChecksum,repoEnsureRenewalLog,repoGetRenewalChecksum,repoRecordRenewalMigration} from '../src/db/seed/renewal-migrations';
const database=process.env.DB_NAME??'';
const apply=process.argv.includes('--apply');
if(!database)throw new Error('DB_NAME_required');
if(!database.startsWith('paketjet_test_')&&!process.argv.includes('--production'))throw new Error('explicit_production_scope_required');
const files=readdirSync('src/db/seed/sql').filter(isRenewalMigration).sort();
const conn=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database,multipleStatements:true});
try {
 if(apply)await repoEnsureRenewalLog(conn);
 for(const file of files){const content=readFileSync(`src/db/seed/sql/${file}`,'utf8');if(/\bDROP\s+(TABLE|DATABASE)|TRUNCATE\s/i.test(content))throw new Error('destructive_migration_rejected');const hash=renewalChecksum(content);if(apply){const previous=await repoGetRenewalChecksum(conn,file);if(previous){if(previous!==hash)throw new Error(`migration_checksum_changed_${file}`);console.log(`ALREADY_APPLIED ${file}`);continue;}await conn.query(content);await repoRecordRenewalMigration(conn,file,hash);}console.log(`${apply?'APPLIED':'PLAN'} ${file} ${hash}`);}
}finally{await conn.end();}
