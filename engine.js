'use strict';
const InvoiceDesk = (() => {
  const fields = ['job_id','customer','job_status','completed_on','amount_usd','po_required','po_number','invoice_status'];
  const sample = fields.join(',') + '\n' + [
    'HV-1040,"Juniper, LLC",completed,2026-11-24,485.00,no,,not_sent',
    'HV-1041,Bluebird Market,completed,2026-11-25,1250.00,yes,PO-827,not_sent',
    'HV-1042,Oakline Dental,completed,2026-11-26,760.00,yes,,not_sent',
    'HV-1043,Maple Street Cafe,completed,2026-11-27,,no,,not_sent',
    'HV-1044,North Loop Studio,in_progress,,310.00,no,,not_sent',
    'HV-1045,Prairie Fitness,completed,2026-11-26,980.00,no,,sent',
    'HV-1046,Orchard Flats,completed,2026-11-27,215.50,no,,not_sent',
    'HV-1046,Orchard Flats,completed,2026-11-27,215.50,no,,not_sent',
    'HV-1047,Summit Books,cancelled,,0,no,,not_sent'
  ].join('\n');
  function parse(input) {
    const s = input.replace(/^\uFEFF/, '');
    if (s.length > 2_000_000) throw Error('CSV exceeds the 2 MB limit.');
    const rows=[]; let row=[], val='', state=0;
    function add() {row.push(val.trim());val='';state=0;}
    function end() {add(); if(row.some(Boolean)||row.length>1) rows.push(row);row=[];}
    for(let i=0;i<s.length;i++){
      const ch=s[i];
      if(state===1){
        if(ch==='"'){
          if(s[i+1]==='"'){val+='"';i++;}else state=2;
        }else val+=ch;
      }else if(ch===',') add();
      else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&s[i+1]==='\n')i++;end();}
      else if(ch==='"' && state===0 && !val) state=1;
      else if(state===2||ch==='"') throw Error('Invalid CSV quoting near record '+(rows.length+1)+'.');
      else val+=ch;
    }
    if(state===1) throw Error('Unclosed quoted field.');
    if(val||row.length||state===2) end();
    if(!rows.length) throw Error('The CSV is empty.');
    const header=rows.shift().map(x=>x.toLowerCase());
    if(new Set(header).size!==header.length) throw Error('Duplicate column names.');
    const missing=fields.filter(f=>!header.includes(f));
    if(missing.length) throw Error('Missing columns: '+missing.join(', ')+'.');
    if(!rows.length) throw Error('The CSV contains headers but no job records.');
    if(rows.length>10000) throw Error('CSV exceeds the 10,000 record limit.');
    return rows.map((r,i)=>{
      if(r.length!==header.length) throw Error('Record '+(i+2)+' has '+r.length+' fields; expected '+header.length+'.');
      return {...Object.fromEntries(fields.map(f=>[f,r[header.indexOf(f)]])),record:i+2};
    });
  }
  function cents(s){
    if(!/^\d{1,8}(\.\d{1,2})?$/.test(s)) return null;
    const [whole, decimal='']=s.split('.');
    return Number(whole)*100+Number(decimal.padEnd(2,'0'));
  }
  function dateOK(s,asOf){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s>asOf||s<'1900-01-01') return false;
    const d=new Date(s+'T00:00:00Z');
    return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;
  }
  function analyze(input,asOf=new Date().toISOString().slice(0,10)){
    if(!dateOK(asOf,'9999-12-31')) throw Error('Choose a valid review date.');
    const rows=parse(input), ids=new Map();
    for (const row of rows) {
      const key=row.job_id.toLowerCase();
      if(key) ids.set(key,1+(ids.get(key)||0));
    }
    return rows.map(row=>{
      const reasons=[];
      const status=row.job_status.toLowerCase(), invoice=row.invoice_status.toLowerCase();
      const po=row.po_required.toLowerCase(), amount=cents(row.amount_usd);
      if(!row.job_id) reasons.push('Missing job ID');
      else if(ids.get(row.job_id.toLowerCase())>1) reasons.push('Duplicate job ID');
      if(!row.customer) reasons.push('Missing customer');
      if(!['completed','in_progress','cancelled'].includes(status)) reasons.push('Unknown job status');
      if(!['not_sent','sent','paid'].includes(invoice)) reasons.push('Unknown invoice status');
      if(reasons.length) return {...row,amount,state:'review',reasons};
      if(invoice!=='not_sent') return {...row,amount,state:'excluded',reasons:['Already invoiced']};
      if(status!=='completed') return {...row,amount,state:'excluded',reasons:[status==='cancelled'?'Cancelled':'Work not complete']};
      if(!dateOK(row.completed_on,asOf)) reasons.push('Missing, invalid or future completion date');
      if(amount===null||amount<=0) reasons.push('Missing or invalid positive amount');
      if(!['yes','no'].includes(po)) reasons.push('PO requirement must be yes or no');
      if(po==='yes'&&!row.po_number) reasons.push('Required PO missing');
      return {...row,amount,state:reasons.length?'review':'ready',reasons:reasons.length?reasons:['Passed demo checks']};
    });
  }
  function stats(rows){
    const out={ready:0,review:0,excluded:0,readyCents:0};
    for(const row of rows){out[row.state]++;if(row.state==='ready')out.readyCents+=row.amount;}
    return out;
  }
  const escape = s => {
    s=String(s);
    if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  function exportCSV(rows){
    const extra=['record_number','queue','reason'];
    return [fields.concat(extra),...rows.map(row=>fields.map(f=>row[f]).concat(row.record,row.state,row.reasons.join('; ')))]
      .map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n';
  }
  return {sample,fields,parse,analyze,stats,exportCSV};
})();
if(typeof module!=='undefined') module.exports=InvoiceDesk;
