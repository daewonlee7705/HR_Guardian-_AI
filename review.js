const controls=[
['Pay discussions',0,/discuss(?:ing)? (?:their |your |our )?(?:pay|wages|salaries|compensation)|salary discussions|pay discussions|earnings secret/i,/must not|may not|cannot|forbid|prohibit|barred|banned|ban on|keep .*secret|disciplin|never|not allowed/i,'Check whether the restriction could interfere with employees discussing working conditions.','Employees may discuss their own pay and working conditions with coworkers.'],
['Collective activity',0,/union|petition|collective action|organizing/i,/must not|may not|forbid|prohibit|banned|ban on|no one may|punish|reduc.*shifts|terminat|disciplin|fire /i,'Check coverage and context. Ask an independent reviewer to examine adverse actions tied to group activity.','Employees may engage in protected collective activity without retaliation.'],
['Working time',1,/overtime|off.the.clock|unrecorded hours|after clocking out/i,/unpaid|not paid|without pay|no pay|not be paid|no overtime pay|work off.the.clock|must work after clocking out|will not pay|never paid/i,'Reconcile actual hours, workweeks, classification and payroll records.','Record all hours worked. Review overtime approval separately from pay obligations.'],
['Reporting harassment',2,/harassment|discrimination|sexual misconduct/i,/only (?:to|through)|supervisor only|solely|punish|fire |disciplin|terminat|may not report/i,'Check whether the only reporting contact could be involved in the complaint.','Employees can contact HR or an independent reviewer, including when a supervisor is involved.'],
['Safety reporting',3,/safety|osha|unsafe|hazard|injur/i,/approval|permission|not report|may not contact|disciplin|punish|forbid|prohibit/i,'Check whether a permission requirement could obstruct reporting or delay a response.','Employees can raise safety concerns promptly and contact the appropriate authorities.'],
['Conflict disclosure',4,/vendor|supplier|conflict of interest|kickback/i,/without disclosure|need not disclose|own contracts|no disclosure|may accept cash|not required to disclose/i,'Review purchasing authority and recusal requirements under the internal ethics policy.','Disclose relevant relationships and refer decisions to an independent approver.'],
['Worker classification',1,/independent contractors?|1099 workers?/i,/automatically|always|regardless|solely|all workers|by default/i,'Verify actual working arrangements, applicable tests, effective dates and state rules.','Review worker classification individually and document the facts and applicable standards.']
];
const sample=['Employees must not discuss their wages with coworkers.','Unauthorized overtime will not be paid.','Employees must report harassment only to their supervisor.','Attendance records are reviewed monthly.','Employees need permission before reporting a hazard.','Managers may select a vendor without disclosure.','All workers are automatically independent contractors.'];
const pagesOf=t=>t.split(/\f/);
function scan(t){
 const out=[];
 pagesOf(t).forEach((p,i)=>p.replace(/\s+/g,' ').split(/(?<=[.!?])\s+|[•;]/).forEach((line,j)=>{
 line=line.trim();if(!line)return;
 controls.forEach(([name,idx,topic,trigger,why,fix],k)=>{
 const x=line.match(topic),y=line.match(trigger);
 if(!x||!y||/not prohibited|not forbidden|no (?:prior )?(?:approval|permission) (?:is )?(?:needed|required)|never punish|will not (?:punish|discipline)|must not (?:punish|discipline|retaliate)/i.test(line))return;
 out.push({name,idx,why,fix,line,page:i+1,clause:j+1,signal:y[0],topic:x[0],k})
 })
 }));return out
}
const trials=[["Talking about compensation is grounds for dismissal.",0],["The handbook explains why unpaid overtime is forbidden.",-1],["Pay questions go to HR.",-1],["Workers need the boss’s blessing to call OSHA.",4],...sample.map((s,i)=>[s,[0,2,3,-1,4,5,6][i]]),['Staff may not engage in union organizing.',1],...controls.map(c=>[c[5],-1]),['Discussing wages is not prohibited.',-1],['No permission is required to report unsafe equipment.',-1],['Employees must keep their earnings secret.',0],['No one may circulate a petition.',1],['Overtime requests must be approved before scheduling.',-1],['No overtime is scheduled on Fridays.',-1],['Staff must work off the clock.',2],['Report discrimination solely through the supervisor.',3],['Managers may accept cash from a supplier.',5]];
function bench(){return trials.map(([s,k])=>({s,k,actual:scan(s).map(o=>o.k)}))}
async function pdfText(data){
 const pdf=await import('./pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',location.href).href;
 const task=pdf.getDocument({data,isEvalSupported:false,useSystemFonts:true,stopAtErrors:true});task.onPassword=()=>task.destroy();
 try{const doc=await task.promise;if(doc.numPages>80)throw Error('Limit 80 pages.');let pages=[];
 for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);pages.push((await p.getTextContent()).items.map(x=>x.str||'').join(' ').trim());p.cleanup()}
 return pages}finally{await task.destroy()}
}
let draft='',base=null,lastPages=[],auditName='Pasted text';
function policyView(){
 $('app').innerHTML=heading('Handbook review','Policy review','Identify clauses for human review. Use fictional English text only.')+
 '<div class="card"><div class="row between"><button id="sampleDoc">Load sample handbook</button><a href="sample.pdf" target="_blank">Sample PDF</a><label>Open PDF or TXT <input type="file" accept=".pdf,.txt" id="upload"></label></div><p class="muted">Local processing · 8 MB / 80 pages · Text PDFs only. Check extraction order before use.</p><div role="status" id="loadState"></div><label for="draft" class="field">Policy text</label><textarea id="draft" maxlength="180000"></textarea><div class="row"><button class="primary" id="scan">Review clauses</button><button id="clear">Clear</button></div></div><div id="output"></div>';
 $('draft').value=draft;
 function load(t,n){lastPages=[];draft=t;auditName=n;base=null;$('draft').value=t;$('loadState').textContent=n;$('output').innerHTML=''}
 $('clear').onclick=()=>{lastPages=[];load('','');$('upload').value=''};
 $('sampleDoc').onclick=async()=>{try{const res=await fetch('sample.pdf');if(!res.ok)throw Error();const pp=await pdfText(new Uint8Array(await res.arrayBuffer()));if(!$('draft'))return;load(pp.join('\f'),'Sample PDF · '+pp.length+' pages');showScan()}catch{if($('draft')){load(sample.join(' '),'Text fallback · PDF reader unavailable');showScan()}}};
 $('draft').oninput=()=>{draft=$('draft').value;lastPages=[];$('output').innerHTML=''};
 $('scan').onclick=showScan;
 $('upload').onchange=async e=>{let f=e.target.files[0];if(!f)return;const status=$('loadState');load('','Reading document…');try{
 if(f.size>8388608)throw Error();const pp=/\.pdf$/i.test(f.name)?await pdfText(new Uint8Array(await f.arrayBuffer())):[await f.text()];
 if(!status.isConnected)return;
 const t=pp.join('\f');if(!t.trim()||t.length>180000||pp.length>80)throw Error();
 load(t,f.name+' · '+pp.length+' page(s) · '+pp.filter(p=>!p.trim()).length+' blank or unreadable');showScan()
 }catch{status.textContent='Unable to extract text. Check size, password or scan quality, or paste text manually.'}}
}
function showScan(){
 draft=$('draft').value;if(!draft.trim())return toast('Load a sample or paste a policy first.');
 const hits=scan(draft);if(base===null)base=hits;lastPages=pagesOf(draft);
 const gone=base.filter(b=>!hits.some(h=>h.k===b.k&&h.line===b.line));
 $('output').innerHTML='<div class="card"><div class="row between"><h2>'+base.length+' initial flags · '+hits.length+' current</h2><button onclick="window.print()">Print / Save PDF</button></div><p>'+esc(auditName)+'</p><p class="muted">Seven English rules check wording and context cues. Missing flags do not establish compliance. Confirm scope and jurisdiction with a qualified reviewer.</p>'+(gone.length?'<p>Changed or removed matches · '+gone.map(b=>b.name).join(', ')+'</p>':'')+'<button onclick="go(\'updates\')">Compare with federal publications</button></div>'+hits.map((h,i)=>{
 let r=rules[h.idx];return '<article class="card"><div class="label">Page '+h.page+' · Passage '+h.clause+'</div><h2>'+h.name+'</h2><blockquote>'+esc(h.line)+'</blockquote><p class="muted">Matched “'+esc(h.topic)+'” and “'+esc(h.signal)+'”</p><p>'+h.why+'</p><p>'+(h.k===6?'<a target="_blank" href="'+dolURL+'">DOL · Classification announcement</a>':r.url?'<a target="_blank" href="'+r.url+'">'+r.source+'</a>':'Internal control · no statutory finding')+'</p><p><b>Draft for review</b> · '+h.fix+'</p><button data-fix="'+i+'">Try this revision</button></article>'}).join('');
 document.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{const h=hits[b.dataset.fix],pp=pagesOf(draft);pp[h.page-1]=pp[h.page-1].replace(/\s+/g,' ').replace(h.line,()=>h.fix);$('draft').value=pp.join('\f');showScan()})
}
const dolURL='https://www.dol.gov/index.php/newsroom/releases/whd/whd20261119';
const snapshot=[{title:'Employee and independent contractor classification under federal wage and hour laws',type:'DOL final rule announcement',publication_date:'2026-11-19',html_url:dolURL}];
let feed=null,stamp='';
function watchView(){
 $('app').innerHTML=heading('U.S. federal scope','Regulatory watch','Connect agency publications to sections of the last reviewed handbook.')+'<div class="card"><div class="row between"><button class="primary" id="refresh">Check Federal Register</button><button onclick="go(\'policy\')">Review handbook</button></div><p class="muted">Checks up to 50 recent rules and proposals from selected agencies. Only agency and document filters leave this tab. Verify applicability, effective dates and later changes.</p><div id="stateFeed" role="status"></div></div><div id="news"></div>';
 paintNews();$('refresh').onclick=refreshNews;
}
function paintNews(){
 $('stateFeed').textContent=stamp||'Saved example · November 19, 2026 · No live check yet';
 const pp=lastPages.length?lastPages:[sample.slice(0,4).join(' '),sample.slice(4).join(' ')];
 $('news').innerHTML='<p class="muted">'+(lastPages.length?'Last reviewed text':'Sample handbook')+' · Title matches indicate where to check. Proposals may change.</p>'+(feed||snapshot).map(d=>{
 const t=d.title;
 const rel=controls.map(([name,idx,re,tr,why],i)=>({name,why,p:pp.flatMap((s,j)=>re.test(s)?[j+1]:[]),ok:re.test(t)||[/pay transparency/i,/labor relations/i,/hours worked/i,/equal employment/i,/occupational safety/i,/ethics/i,/worker classification/i][i].test(t)})).filter(r=>r.p.length&&r.ok);
 return '<div class="card"><small>'+esc(d.publication_date)+' · '+esc(d.type)+'</small><h2><a rel="noopener" target="_blank" href="'+esc(d.html_url)+'">'+esc(d.title)+'</a></h2>'+(rel.map(r=>'<p><b>'+r.name+' · p. '+r.p.join(', ')+'</b> '+r.why+'</p>').join('')||'<small>No shared topic detected. Manual review required.</small>')+'</div>'
 }).join('')
}
async function refreshNews(){
 const el=$('stateFeed');el.textContent='Checking agency publications…';
 try{let u=new URL('https://www.federalregister.gov/api/v1/documents.json');u.searchParams.set('per_page','50');u.searchParams.set('order','newest');
 for(let a of ['labor-department','national-labor-relations-board','equal-employment-opportunity-commission','occupational-safety-and-health-administration','wage-and-hour-division'])u.searchParams.append('conditions[agencies][]',a);
 for(let a of ['RULE','PRORULE'])u.searchParams.append('conditions[type][]',a);
 const res=await fetch(u,{signal:AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error();
 const list=(await res.json()).results.filter(d=>/^https:\/\/(www\.)?federalregister\.gov\//.test(d.html_url));if(!list.length)throw Error();
 feed=list;stamp='Retrieved '+list.length+' records · '+new Date().toLocaleString();
 }catch{feed=null;stamp='Live check unavailable. Showing the saved November 19, 2026 example only.'}
 if(el.isConnected)paintNews()
}
function validation(){
 const rows=bench(),err=r=>r.k<0?r.actual.length>0:!r.actual.includes(r.k);
 $('app').insertAdjacentHTML('beforeend','<section class="card"><h2>Policy rule tests</h2><p>'+rows.filter(r=>!err(r)).length+' / '+rows.length+' expected results on synthetic examples. These checks include known failure cases and do not measure legal accuracy.</p><details><summary>Inspect expected and observed results</summary>'+rows.map(r=>'<div class="event"><b>'+(err(r)?'Mismatch':'Match')+'</b> · '+esc(r.s)+'<p class="muted">Expected '+(controls[r.k]?.[0]||'no flag')+' · Observed '+(r.actual.map(i=>controls[i][0]).join(', ')||'no flag')+'</p></div>').join('')+'</details></section>')
}
