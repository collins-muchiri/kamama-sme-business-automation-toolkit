import {presets,initial,makeQuote,acceptQuote,issue,payment,move,reminders} from './model.js';
const $=id=>document.getElementById(id);let s=initial('hardware'),timer;
const money=n=>new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:2}).format(n/100);
const text=(id,value)=>{$(id).textContent=value};
function notice(msg){text('feedback',msg);$('feedback').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('feedback').classList.remove('show'),3500)}
function element(tag,content){const e=document.createElement(tag);e.textContent=content;return e}
function button(id,action){$(id).addEventListener('click',()=>{try{action();render()}catch(e){notice(e.message)}})}
function reset(industry){s=initial(industry);const p=presets[industry];$('item').value=p.item;$('qty').value=p.quantity;$('price').value=p.price;$('discount').value=0;$('payment').value=1000;$('stock-qty').value=17;render()}
function render(){
const p=presets[s.industry],q=s.quote,i=s.invoice,paid=i?.paid??0,balance=(i?.total??0)-paid,alerts=reminders(s);
text('business',p.label+' demo');text('template-name',p.template);
text('m-enquiries',s.enquiries);text('m-quotes',money(q?.total??0));text('m-invoiced',money(i?.total??0));text('m-cash',money(paid));text('m-balance',money(balance));text('m-alerts',alerts.length);
$('paid-bar').style.width=(i?paid/i.total*100:0)+'%';text('paid-label',money(paid));text('balance-label',money(balance));
$('pipeline').replaceChildren(...[['Enquiry captured',s.enquiries],['Quotation created',q?1:0],['Invoice issued',i?1:0],['Payment complete',i&&balance===0?1:0]].map(([name,val])=>{const d=element('div','');d.append(element('span',name),element('b',val));return d}));
$('enquiry-rows').replaceChildren(...Array.from({length:s.enquiries},(_,idx)=>{const tr=element('tr','');for(const v of ['DEMO-E-'+String(idx+1).padStart(3,'0'),p.request,'Sample Customer '+(idx+1),idx===0?(i?'Won':q?'Quote prepared':'New'):'New'])tr.append(element('td',v));return tr}));
text('q-state',q?.accepted?'Accepted':q?'Prepared':'Draft');text('summary-line',q?p.item+' × '+q.qty:p.item);text('summary-total',money(q?.total??0));text('quote-total',money(q?.total??0));
$('save-quote').disabled=!!q?.accepted;$('qty').disabled=!!q?.accepted;$('price').disabled=!!q?.accepted;$('discount').disabled=!!q?.accepted;$('accept').disabled=!q||q.accepted;$('print').disabled=!q;$('issue').disabled=!q?.accepted||!!i;
text('invoice-state',!i?'Not issued':balance===0?'Paid':paid>0?'Partially paid':'Unpaid');text('invoice-value',money(i?.total??0));text('cash-value',money(paid));text('balance-value',money(balance));$('record-payment').disabled=!i||balance===0;
$('payment-history').replaceChildren(...s.payments.map((v,idx)=>element('li','DEMO-P-'+(idx+1)+' · '+money(v))));
$('stock-area').hidden=!p.tracked;$('service-stock').hidden=p.tracked;text('stock-item',p.item);text('stock-value',s.stock);text('stock-label',s.stock<=5?'Low stock':'In stock');$('stock-label').classList.toggle('warn',s.stock<=5);
$('reminder-list').replaceChildren(...(alerts.length?alerts.map(v=>{const d=element('div','');d.className='reminder';d.append(element('span',v),element('strong','Open'));return d}):[element('p','No open reminders.')]));
}
$('industry').addEventListener('change',()=>reset($('industry').value));button('reset',()=>{reset($('industry').value);notice('Demo reset.')});button('add-enquiry',()=>{if(s.enquiries>=10)throw Error('Demo limited to ten sample enquiries.');s.enquiries++;notice('Sample enquiry added.')});
button('save-quote',()=>{s.quote=makeQuote(Number($('qty').value),Number($('price').value),Number($('discount').value));notice('Quotation prepared.')});button('accept',()=>{acceptQuote(s);notice('Sample acceptance recorded.')});button('issue',()=>{issue(s);notice('Demo invoice issued.')});button('record-payment',()=>{payment(s,Number($('payment').value));notice('Sample payment recorded.')});button('dispatch',()=>{move(s,Number($('stock-qty').value),-1);notice('Stock dispatched.')});button('receipt',()=>{move(s,Number($('stock-qty').value),1);notice('Stock received.')});button('print',()=>window.print());
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('nav a').forEach(x=>x.classList.remove('active'));a.classList.add('active')}));reset('hardware');
