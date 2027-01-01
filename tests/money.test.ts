import test from "node:test";
import assert from "node:assert/strict";
import { money,quantity,fmt,lineTotal } from "../src/domain/money";
import { hashPassword,verifyPassword } from "../src/auth/password";
test("exact currency, quantities, discounts and tax",()=>{assert.equal(money("10.05"),1005n);assert.equal(quantity("1.125"),1125n);assert.equal(fmt(600000n),"6000.00");assert.equal(lineTotal({quantity:1500n,unitPrice:10000n,discountBps:1000,taxBps:1600}),15660n);assert.throws(()=>money("0.001"));assert.throws(()=>money("-1"))});
test("password hashing and verification",()=>{const h=hashPassword("a unique test passphrase");assert.ok(verifyPassword("a unique test passphrase",h));assert.equal(verifyPassword("wrong password",h),false);assert.notEqual(h,hashPassword("a unique test passphrase"))});
