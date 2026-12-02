import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { mobileTransactionToCanonical, assertCanonicalTransferPairs } from "../src/sync/adapters";
const stamp="2026-12-02T00:00:00.000Z";
const row=(id:string,direction:"in"|"out",account_id:string)=>({id,account_id,category_id:null,transfer_group_id:"g1",transfer_direction:direction,type:"transfer",amount_minor:500,description:"Move",notes:null,occurred_at:stamp,created_at:stamp,updated_at:stamp,deleted_at:null,currency_code:"PHP"});
describe("canonical transaction normalization",()=>{
 it("maps mobile integer minor units and transfer metadata",()=>{const result=mobileTransactionToCanonical(row("out","out","cash"));assert.equal(result.amountMinor,500);assert.equal(result.transferDirection,"out");});
 it("rejects unsupported currency precision",()=>{assert.throws(()=>mobileTransactionToCanonical({...row("out","out","cash"),currency_code:"JPY"}),/different precision/);});
 it("requires complete matching transfer pairs",()=>{const pair=[mobileTransactionToCanonical(row("out","out","cash")),mobileTransactionToCanonical(row("in","in","bank"))];assert.doesNotThrow(()=>assertCanonicalTransferPairs(pair));assert.throws(()=>assertCanonicalTransferPairs(pair.slice(0,1)),/incomplete/);});
});
