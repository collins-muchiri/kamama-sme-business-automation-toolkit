import test from 'node:test';import assert from 'node:assert/strict';
import {initial,presets,addEnquiry,addLine,removeLine,choose,selected,sendQuote,acceptQuote,issue,payment,move,reminders,metrics,sample,csv} from './model.js';
test('six industry presets complete multi-line quote and payment flow',()=>{for(const [id,p] of Object.entries(presets)){const s=initial(id);assert.throws(()=>issue(s));addEnquiry(s);p.items.forEach((x,i)=>addLine(s,i,x.quantity,x.price,0));const total=p.items.reduce((a,x)=>a+x.quantity*x.price*100,0);assert.equal(selected(s).quote.total,total);assert.throws(()=>acceptQuote(s));sendQuote(s);assert.throws(()=>addLine(s,0,1,1,0));assert.throws(()=>removeLine(s,0));acceptQuote(s);issue(s);assert.throws(()=>issue(s));payment(s,1);assert.throws(()=>payment(s,total/100));payment(s,(total-100)/100);assert.equal(metrics(s).cash,total);assert.equal(metrics(s).paid,1);assert.equal(reminders(s).length,0)}});
test('separate enquiries and independent financial snapshots',()=>{const s=sample('hardware');assert.equal(metrics(s).issued,1);assert.equal(metrics(s).enquiries,2);const before=metrics(s).invoiced;addLine(s,0,1,100,10);assert.equal(selected(s).quote.total,9000);assert.equal(metrics(s).invoiced,before);removeLine(s,0);assert.equal(selected(s).quote.total,0);choose(s,1);assert.equal(selected(s).invoice.total,before);assert.match(csv(s),/Sample Customer 2/)});
test('stock threshold and inventory-free presets',()=>{const s=initial('hardware');move(s,0,17,-1);assert.equal(s.stock[0],3);assert.equal(reminders(s)[0].kind,'Stock');assert.throws(()=>move(s,0,4,-1));move(s,0,10,1);assert.equal(reminders(s).length,0);assert.throws(()=>move(initial('services'),0,1,1))});
test('invalid inputs and no duplicate issue',()=>{const s=initial('retail');addEnquiry(s);assert.throws(()=>addLine(s,99,1,1,0));assert.throws(()=>addLine(s,0,1,1,100));assert.throws(()=>sendQuote(s));assert.throws(()=>payment(s,0));assert.throws(()=>choose(s,20));assert.throws(()=>initial('bad'))});

test('case study: synthetic hardware balance, alert and audit evidence',()=>{
  const s=sample('hardware');
  const before=metrics(s);
  assert.deepEqual({enquiries:before.enquiries, invoiced:before.invoiced, cash:before.cash, balance:before.invoiced-before.cash, stock:s.stock[0], alerts:before.alerts},{enquiries:2,invoiced:1320000,cash:660000,balance:660000,stock:3,alerts:3});
  choose(s,1);
  payment(s,6600);
  move(s,0,10,1);
  const after=metrics(s);
  assert.deepEqual({cash:after.cash,balance:after.invoiced-after.cash,stock:s.stock[0],alerts:after.alerts},{cash:1320000,balance:0,stock:13,alerts:1});
  assert.match(csv(s),/13200\.00","13200\.00","0\.00/);
  assert.ok(s.activity.some(x=>x.includes('Sample payment recorded')));
  assert.ok(s.activity.some(x=>x.includes('Received 10')));
});
