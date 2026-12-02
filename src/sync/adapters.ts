import type { SQLiteDatabase } from "expo-sqlite";
import { SYNC_PROTOCOL_VERSION, SYNC_SCHEMA_VERSION, validateCanonicalSnapshot, type CanonicalRecord, type CanonicalSnapshot } from "./contract";

const ZERO_DECIMAL = new Set(["BIF","CLP","DJF","GNF","ISK","JPY","KMF","KRW","PYG","RWF","UGX","VND","VUV","XAF","XOF","XPF"]);
const THREE_DECIMAL = new Set(["BHD","IQD","JOD","KWD","LYD","OMR","TND"]);
function currencyExponent(currency:string):number { const code=currency.toUpperCase(); if(!/^[A-Z]{3}$/.test(code))throw new Error("Unsupported currency code."); return ZERO_DECIMAL.has(code)?0:THREE_DECIMAL.has(code)?3:2; }
function base(row:Record<string,unknown>):Pick<CanonicalRecord,"id"|"createdAt"|"updatedAt"|"deletedAt"> {
 return {id:String(row.id),createdAt:String(row.created_at),updatedAt:String(row.updated_at),...(row.deleted_at?{deletedAt:String(row.deleted_at)}:{})};
}
function account(row:Record<string,unknown>):CanonicalRecord {
 const type=row.type==="credit_card"?"credit":row.type;
 return {...base(row),name:String(row.name),accountType:type,currencyCode:String(row.currency_code).toUpperCase(),
 openingBalanceMinor:Number(row.opening_balance_minor),isArchived:Number(row.is_archived)===1};
}
function category(row:Record<string,unknown>):CanonicalRecord {
 return {...base(row),name:String(row.name),type:String(row.type),icon:row.icon??null,color:row.color??null,isSystem:Number(row.is_system)===1,
 ...(row.source_name!==null&&row.source_name!==undefined?{sourceName:row.source_name}:{})};
}
const LINKED_TRANSACTION_PREFIXES=["loan-","loan-payment-","subscription-payment-","goal-contribution-"];
export function isPlatformLinkedTransaction(id:string):boolean{return LINKED_TRANSACTION_PREFIXES.some(prefix=>id.startsWith(prefix));}
export function assertTwoDecimalCurrency(currency:string):void {
 if(currencyExponent(currency)!==2)throw new Error("This platform stores transaction amounts at two decimal places; this currency requires a different precision and cannot be exported losslessly yet.");
}
export function mobileTransactionToCanonical(row:Record<string,unknown>):CanonicalRecord {
 const currency=String(row.currency_code).toUpperCase(); assertTwoDecimalCurrency(currency);
 const amount=Number(row.amount_minor);
 if(!Number.isSafeInteger(amount)||amount<0)throw new Error("Transaction has an invalid minor-unit amount.");
 const type=String(row.type);
 const group=row.transfer_group_id??null,direction=row.transfer_direction??null;
 if(type==="transfer"&&(!group||!direction))throw new Error("Transfer is missing its pair metadata.");
 if(type!=="transfer"&&(group||direction))throw new Error("Non-transfer transaction contains transfer metadata.");
 return {...base(row),accountId:String(row.account_id),categoryId:row.category_id===null?null:String(row.category_id),
 transferGroupId:group,transferDirection:direction,type,amountMinor:amount,description:String(row.description??""),
 notes:row.notes===null?null:String(row.notes??""),occurredAt:String(row.occurred_at),currencyCode:currency};
}
export function assertCanonicalTransferPairs(rows:CanonicalRecord[]):void {
 const groups=new Map<string,CanonicalRecord[]>();
 for(const row of rows)if(row.type==="transfer"){const group=row.transferGroupId;if(typeof group!=="string"||!group)throw new Error(`Transfer ${row.id} is missing a transfer group.`);groups.set(group,[...(groups.get(group)??[]),row]);}
 for(const [group,pair] of groups){const directions=pair.map(row=>row.transferDirection).sort().join(",");
 if(pair.length!==2||directions!=="in,out"||pair[0].accountId===pair[1].accountId||pair[0].amountMinor!==pair[1].amountMinor||
 pair[0].currencyCode!==pair[1].currencyCode||pair[0].deletedAt!==pair[1].deletedAt)throw new Error(`Transfer group ${group} is incomplete or inconsistent.`);}
}
/** Read-only export. Transaction snapshots include account and category dependencies. */
export async function createMobileCanonicalSnapshot(db:SQLiteDatabase,deviceId:string,collections:("accounts"|"categories"|"transactions")[]=["accounts","categories","transactions"],exportedAt=new Date().toISOString()):Promise<CanonicalSnapshot>{
 if(!deviceId.trim())throw new Error("A stable device ID is required.");
 if(collections.includes("transactions")&&(!collections.includes("accounts")||!collections.includes("categories")))throw new Error("Transaction snapshots must include accounts and categories.");
 const snapshot:CanonicalSnapshot={format:"budgetnest.sync-snapshot",protocolVersion:SYNC_PROTOCOL_VERSION,schemaVersion:SYNC_SCHEMA_VERSION,exportedAt,deviceId,collections:{}};
 if(collections.includes("accounts")){const rows=await db.getAllAsync<Record<string,unknown>>("SELECT * FROM accounts");snapshot.collections.accounts=rows.map(account);
 for(const row of snapshot.collections.accounts){currencyExponent(String(row.currencyCode));if(!Number.isSafeInteger(row.openingBalanceMinor))throw new Error("Invalid account opening balance.");}}
 if(collections.includes("categories")){const rows=await db.getAllAsync<Record<string,unknown>>("SELECT * FROM categories");snapshot.collections.categories=rows.map(category);}
 if(collections.includes("transactions")){
 const rows=await db.getAllAsync<Record<string,unknown>>("SELECT t.*, a.currency_code FROM transactions t JOIN accounts a ON a.id=t.account_id");
 const mapped=rows.filter(row=>!isPlatformLinkedTransaction(String(row.id))).map(mobileTransactionToCanonical);
 assertCanonicalTransferPairs(mapped);snapshot.collections.transactions=mapped;
 }
 validateCanonicalSnapshot(snapshot);return snapshot;
}
