export const SYNC_PROTOCOL_VERSION = 1 as const;
export const SYNC_SCHEMA_VERSION = 1 as const;
export type SyncCollection = "accounts" | "categories" | "recurring_rules" | "transactions" | "budgets" | "savings_goals" | "goal_contributions" | "subscriptions" | "subscription_payments" | "loans" | "loan_payments" | "activity_logs" | "app_settings";
export type CanonicalRecord = { id:string; createdAt:string; updatedAt:string; deletedAt?:string|null; [field:string]:unknown };
export type CanonicalSnapshot = { format:"budgetnest.sync-snapshot"; protocolVersion:1; schemaVersion:1; exportedAt:string; deviceId:string; collections:Partial<Record<SyncCollection,CanonicalRecord[]>> };
const moneyFields = new Set(["openingBalanceMinor","amountMinor","targetAmountMinor","currentAmountMinor","principalMinor","interestPaidMinor","principalPaidMinor"]);
function object(value:unknown):value is Record<string,any>{return typeof value==="object"&&value!==null&&!Array.isArray(value);}
function iso(value:unknown):value is string{return typeof value==="string"&&!Number.isNaN(Date.parse(value))&&/^\d{4}-\d{2}-\d{2}T/.test(value);}
export function validateCanonicalSnapshot(value:unknown):asserts value is CanonicalSnapshot {
 if(!object(value)||value.format!=="budgetnest.sync-snapshot"||value.protocolVersion!==1||value.schemaVersion!==1||!iso(value.exportedAt)||typeof value.deviceId!=="string"||!value.deviceId.trim()||!object(value.collections)) throw new Error("Unsupported or malformed BudgetNest sync snapshot.");
 for(const [name,rows] of Object.entries(value.collections)){if(!["accounts","categories","recurring_rules","transactions","budgets","savings_goals","goal_contributions","subscriptions","subscription_payments","loans","loan_payments","activity_logs","app_settings"].includes(name)||!Array.isArray(rows))throw new Error("Unsupported sync collection: "+name);
 const ids=new Set<string>(); for(const row of rows){if(!object(row)||typeof row.id!=="string"||!row.id.trim()||!iso(row.createdAt)||!iso(row.updatedAt)||(row.deletedAt!==undefined&&row.deletedAt!==null&&!iso(row.deletedAt)))throw new Error("Invalid canonical record in "+name+"."); if(ids.has(row.id))throw new Error("Duplicate record ID in "+name+": "+row.id);ids.add(row.id);for(const [field,v] of Object.entries(row))if(moneyFields.has(field)&&v!==undefined&&(!Number.isSafeInteger(v)||(v as number)<0))throw new Error("Invalid minor-unit money field: "+field);}}
}
