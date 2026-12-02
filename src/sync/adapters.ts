import type { SQLiteDatabase } from "expo-sqlite";
import { SYNC_PROTOCOL_VERSION, SYNC_SCHEMA_VERSION, validateCanonicalSnapshot, type CanonicalRecord, type CanonicalSnapshot } from "./contract";

const ZERO_DECIMAL = new Set(["BIF","CLP","DJF","GNF","ISK","JPY","KMF","KRW","PYG","RWF","UGX","VND","VUV","XAF","XOF","XPF"]);
const THREE_DECIMAL = new Set(["BHD","IQD","JOD","KWD","LYD","OMR","TND"]);
function currencyExponent(currency:string):number { const code=currency.toUpperCase(); if(!/^[A-Z]{3}$/.test(code))throw new Error("Unsupported currency code."); return ZERO_DECIMAL.has(code)?0:THREE_DECIMAL.has(code)?3:2; }
function account(row:Record<string,unknown>):CanonicalRecord {
 const type=row.type==="credit_card"?"credit":row.type;
 return {id:String(row.id),createdAt:String(row.created_at),updatedAt:String(row.updated_at),...(row.deleted_at?{deletedAt:String(row.deleted_at)}:{}),
 name:String(row.name),accountType:type,currencyCode:String(row.currency_code).toUpperCase(),
 openingBalanceMinor:Number(row.opening_balance_minor),isArchived:Number(row.is_archived)===1};
}
function category(row:Record<string,unknown>):CanonicalRecord {
 return {id:String(row.id),createdAt:String(row.created_at),updatedAt:String(row.updated_at),...(row.deleted_at?{deletedAt:String(row.deleted_at)}:{}),
 name:String(row.name),type:String(row.type),icon:row.icon??null,color:row.color??null,isSystem:Number(row.is_system)===1,
 ...(row.source_name!==null&&row.source_name!==undefined?{sourceName:row.source_name}:{})};
}
/** Read-only snapshot adapter. Writes/merges are intentionally deferred until conflict policy is implemented. */
export async function createMobileCanonicalSnapshot(db:SQLiteDatabase,deviceId:string,collections:("accounts"|"categories")[]=["accounts","categories"],exportedAt=new Date().toISOString()):Promise<CanonicalSnapshot>{
 if(!deviceId.trim())throw new Error("A stable device ID is required.");
 const snapshot:CanonicalSnapshot={format:"budgetnest.sync-snapshot",protocolVersion:SYNC_PROTOCOL_VERSION,schemaVersion:SYNC_SCHEMA_VERSION,exportedAt,deviceId,collections:{}};
 if(collections.includes("accounts")){const rows=await db.getAllAsync<Record<string,unknown>>("SELECT * FROM accounts");snapshot.collections.accounts=rows.map(account);for(const row of snapshot.collections.accounts){const code=String(row.currencyCode);currencyExponent(code);if(!Number.isSafeInteger(row.openingBalanceMinor))throw new Error("Invalid account opening balance.");}}
 if(collections.includes("categories")){const rows=await db.getAllAsync<Record<string,unknown>>("SELECT * FROM categories");snapshot.collections.categories=rows.map(category);}
 validateCanonicalSnapshot(snapshot);return snapshot;
}
