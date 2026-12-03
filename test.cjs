const {test}=require('node:test'), a=require('node:assert/strict');
const E=require('./engine.js'), date='2026-12-03', h=E.fields.join(',');
const run=(rows)=>E.analyze(h+'\n'+rows.join('\n'),date);
const make=(edit={})=>Object.values({job:'J-1',customer:'Acme',status:'completed',date:'2026-11-28',amount:'199.99',req:'no',po:'',invoice:'not_sent',...edit}).join(',');
test('sample balances and ready total excludes every other queue',()=>a.deepEqual(E.stats(E.analyze(E.sample,date)),{ready:2,review:4,excluded:3,readyCents:173500}));
test('completed work with a required PO can enter ready',()=>a.equal(run([make({req:'yes',po:'P1'})])[0].state,'ready'));
test('missing PO, price, and completion date each require review',()=>a.equal(run([make({req:'yes',amount:'',date:''})])[0].reasons.length,3));
test('already sent or paid, unfinished, cancelled excluded',()=>{
 for(const edit of [{invoice:'sent'},{invoice:'paid'},{status:'cancelled'},{status:'in_progress'}]) a.equal(run([make(edit)])[0].state,'excluded');
});
test('unknown status never becomes ready',()=>a.equal(run([make({invoice:'maybe'})])[0].state,'review'));
test('duplicate seen on a sent invoice still blocks both',()=>a.deepEqual(run([make(),make({job:'j-1',invoice:'sent'})]).map(x=>x.state),['review','review']));
test('invalid calendar dates and future dates stay in review',()=>{
 for(const d of ['2026-02-30','2026-12-04','yesterday']) a.equal(run([make({date:d})])[0].state,'review');
});
test('negative, zero, extra precision and scientific notation held',()=>{
 for(const amount of ['-1','0','2.345','1e4']) a.equal(run([make({amount})])[0].state,'review');
});
test('money totals use integer cents',()=>a.equal(E.stats(run([make({amount:'0.10'}), make({job:'J-2',amount:'0.20'})])).readyCents,30));
test('BOM, CRLF, quoted commas and escaped quotes import',()=>a.equal(E.parse('\uFEFF'+h+'\r\n'+make({customer:'"Juniper, ""LLC"""'}))[0].customer,'Juniper, "LLC"'));
test('quoted multiline names and reordered columns import',()=>{
 const line=make({customer:'"Acme\nNorth"'});
 a.equal(E.parse(h+'\n'+line)[0].customer,'Acme\nNorth');
 a.equal(E.analyze('notes,customer,job_id,'+E.fields.slice(2).join(',')+'\nignored,Acme,J-1,'+make().split(',').slice(2).join(','),date)[0].state,'ready');
});
test('malformed CSV rejects the import',()=>{
 for(const s of ['wrong\nhi',h,h+'\nJ-1,Other',h+'\nJ-1,"unterminated',h+',job_id\n'+make()+',J-1']) a.throws(()=>E.analyze(s,date));
});
test('CSV exports neutralize spreadsheet formula prefixes',()=>a.match(E.exportCSV(run([make({customer:'=1+1'})])),/"'=1\+1"/));
test('review must use a real date',()=>a.throws(()=>E.analyze(E.sample,'2026-02-30')));
