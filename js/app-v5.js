(function(){
"use strict";
var API="https://cognitive-api.houseartbase.workers.dev";
function $(s){return document.querySelector(s)}
function toast(msg){var t=$("#toast");if(!t)return;t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("show")},3400)}
var burger=$("#burger"),menu=$("#menu");
if(burger&&menu){burger.addEventListener("click",function(){menu.classList.toggle("open")})}
document.querySelectorAll(".sw").forEach(function(sw){
 sw.addEventListener("click",function(){sw.classList.toggle("off");sw.setAttribute("aria-checked",sw.classList.contains("off")?"false":"true")});
});
function bindRange(id,out,fmt){var r=$(id),o=$(out);if(!r||!o)return;function upd(){o.textContent=fmt(r.value)}r.addEventListener("input",upd);upd()}
bindRange("#maxPos","#maxPosOut",function(v){return (v/100).toFixed(2)+" ETH"});
bindRange("#confReq","#confReqOut",function(v){return v+"%"});
bindRange("#courtConf","#courtConfOut",function(v){return v+"%"});
var action="buy";
document.querySelectorAll(".seg button").forEach(function(b){
 b.addEventListener("click",function(){
  document.querySelectorAll(".seg button").forEach(function(x){x.classList.remove("on")});
  b.classList.add("on");action=b.getAttribute("data-action");
 });
});
function api(path,opts){
 return fetch(API+path,Object.assign({headers:{"Content-Type":"application/json"}},opts||{}))
 .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||("HTTP "+r.status));return j})});
}
var myAgent=null;
try{myAgent=JSON.parse(localStorage.getItem("cognitive-agent")||"null")}catch(e){}
function showAgent(a){
 myAgent=a;
 try{localStorage.setItem("cognitive-agent",JSON.stringify(a))}catch(e){}
 var box=$("#agentResult");if(!box)return;
 box.classList.add("show");
 $("#agentResultBody").innerHTML=
  "<b>"+esc(a.name)+"</b> is live on web.<div class='mono'>AGENT ID · "+esc(a.id)+"<br>TELEGRAM PAIRING CODE · "+esc(a.telegramPairingCode||a.pairingCode||"")+"<br>PASSPORT · "+((a.passport&&a.passport.score)!=null?a.passport.score:"no receipts yet")+"</div>"+
  "<p style='margin-top:10px;font-size:14px;color:#c2b2e2'>Open one Cognitive bot in Telegram and send pairing code above. Same mind, same passport, inside your chat. Bot opens to public after pairing goes live; your code stays valid.</p>";
 var idEl=$("#courtAgentId");if(idEl&&!idEl.value)idEl.value=a.id;
 var pp=$("#passportId");if(pp&&!pp.value)pp.value=a.id;
}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
if(myAgent&&myAgent.id){showAgent(myAgent)}
var createBtn=$("#createAgent");
if(createBtn){createBtn.addEventListener("click",function(){
 var name=($("#agentName").value||"").trim();
 var mandate=($("#mandate").value||"").trim();
 if(name.length<2){toast("Give your agent a name first");return}
 if(mandate.length<12){toast("Write a mandate in plain words");return}
 createBtn.disabled=true;createBtn.innerHTML="Creating agent…<small>SEALING MANDATE ON INK</small>";
 api("/agent",{method:"POST",body:JSON.stringify({
  name:name,mandate:mandate,
  maxPositionEth:Number($("#maxPos").value)/100,
  confidence:Number($("#confReq").value),
  cloneShield:!$("#swClone").classList.contains("off"),
  humanApproval:!$("#swHuman").classList.contains("off"),
  nogoScoring:!$("#swNogo").classList.contains("off"),
  website:$("#hp").value
 })}).then(function(j){
  var ag=j.agent||j;if(j.telegramPairingCode)ag.telegramPairingCode=j.telegramPairingCode;showAgent(ag);toast("Agent created. Pairing code ready.");
  $("#agentResult").scrollIntoView({behavior:"smooth",block:"center"});
 }).catch(function(e){toast("Could not create agent: "+e.message)})
 .finally(function(){createBtn.disabled=false;createBtn.innerHTML="Create agent on web<small>COGNITIVE.INK STUDIO</small>"});
})}
var tgBtn=$("#deployTg");
if(tgBtn){tgBtn.addEventListener("click",function(){
 if(!myAgent){toast("Create your agent first, then deploy to Telegram");var n=$("#agentName");if(n)n.focus();return}
 var code=myAgent.telegramPairingCode||myAgent.pairingCode||"";
 if(navigator.clipboard&&code){navigator.clipboard.writeText(code)}
 toast("Pairing code copied: "+code);
})}
var copyPair=$("#copyPair");
if(copyPair){copyPair.addEventListener("click",function(){
 if(!myAgent)return;var code=myAgent.telegramPairingCode||myAgent.pairingCode||"";
 if(navigator.clipboard){navigator.clipboard.writeText(code)}toast("Pairing code copied");
})}
var courtBtn=$("#runCourt");
if(courtBtn){courtBtn.addEventListener("click",function(){
 var ca=($("#courtCa").value||"").trim();
 if(!/^0x[0-9a-fA-F]{40}$/.test(ca)){toast("Paste a valid contract address");return}
 courtBtn.disabled=true;courtBtn.textContent="Court is in session…";
 api("/court",{method:"POST",body:JSON.stringify({
  agentId:($("#courtAgentId").value||"").trim()||undefined,
  contractAddress:ca,action:action,
  amountEth:Number($("#courtAmount").value||0),
  confidence:Number($("#courtConf").value),
  thesis:($("#courtThesis").value||"").trim(),
  source:({onchain:"own",official:"web",x:"x",telegram:"telegram",agent:"own"})[$("#courtSource").value]||"other"
 })}).then(function(j){
  var r=j.receipt||j;var args=j.arguments||r.arguments||{};
  $("#courtResult").classList.add("show");
  var v=(r.verdict||"HOLD").toUpperCase();
  document.querySelectorAll(".verdict span").forEach(function(s){
   s.className="";if(s.textContent===v)s.className="on-"+v.toLowerCase();
  });
  $("#mindProp").textContent=args.proponent||"";
  $("#mindSkep").textContent=args.skeptic||"";
  $("#mindJudge").textContent=args.riskJudge||"";
  $("#receiptBody").innerHTML="<b>Receipt sealed before outcome.</b><div class='mono'>RECEIPT · "+esc(r.id||"")+"<br>HASH · "+esc(r.hash||"")+"<br>VERDICT · "+esc(v)+(r.token&&r.token.symbol?"<br>TOKEN · $"+esc(r.token.symbol):"")+"</div>";
  toast("Verdict "+v+". Receipt sealed.");
  $("#courtResult").scrollIntoView({behavior:"smooth",block:"center"});
  loadState();
 }).catch(function(e){toast("Court failed: "+e.message)})
 .finally(function(){courtBtn.disabled=false;courtBtn.textContent="Challenge my mind"});
})}
var shareBtn=$("#shareCourt");
if(shareBtn){shareBtn.addEventListener("click",function(){
 var v=document.querySelector(".verdict span[class^=on-]");var verdict=v?v.textContent:"HOLD";
 var text="My decision faced Cognitive Court on @inkonchain. Verdict: "+verdict+". Receipt sealed before outcome. Every important decision gets a second mind. cognitive.ink";
 window.open("https://x.com/intent/post?text="+encodeURIComponent(text),"_blank");
})}
var ppBtn=$("#loadPassport");
if(ppBtn){ppBtn.addEventListener("click",function(){
 var id=($("#passportId").value||"").trim();
 if(!id){toast("Paste an Agent ID");return}
 ppBtn.disabled=true;
 api("/passport?agentId="+encodeURIComponent(id)).then(function(j){
  var p=j.passport||j;
  $("#passportResult").classList.add("show");
  $("#ppScore").textContent=(p.score==null?"–":p.score);
  $("#ppName").textContent=j.name||p.name||id;
  $("#ppMeta").textContent="AGENT ID · "+id+" · "+(p.receipts||0)+" RECEIPTS";
  setBar("#barJudgment",p.score);setBar("#barRestraint",p.mandateAdherencePct);setBar("#barCalibration",p.completenessPct);
  $("#ppNote").textContent=p.note||"Score grows from sealed receipts and measured outcomes. No receipts, no invented score.";
 }).catch(function(e){toast("Passport failed: "+e.message)})
 .finally(function(){ppBtn.disabled=false});
})}
function setBar(sel,val){var el=$(sel);if(!el)return;var v=(val==null?0:Math.max(0,Math.min(100,val)));el.style.width=v+"%";var lab=el.closest(".bar");if(lab){var b=lab.querySelector("label b");if(b)b.textContent=(val==null?"–":val)}}
function loadState(){
 api("/state").then(function(j){
  var s=j.state||j;
  if($("#stAgents"))$("#stAgents").textContent=s.agents!=null?s.agents:"–";
  if($("#stReceipts"))$("#stReceipts").textContent=s.receipts!=null?s.receipts:"–";
  if($("#stCourt"))$("#stCourt").textContent=s.courtChecks!=null?s.courtChecks:"–";
 }).catch(function(){});
}
if($("#stAgents"))loadState();
document.querySelectorAll("[data-copy]").forEach(function(b){
 b.addEventListener("click",function(){
  var t=b.getAttribute("data-copy");
  if(navigator.clipboard){navigator.clipboard.writeText(t)}toast("Copied");
 });
});

// v2 smooth protocol UX: progress, nav state, reveal, menu hygiene.
var prog=document.createElement("div");prog.className="progress";document.body.appendChild(prog);
var navEl=document.querySelector("nav");
function onScroll(){var h=document.documentElement;var max=h.scrollHeight-innerHeight;prog.style.width=(max>0?(scrollY/max*100):0)+"%";if(navEl)navEl.classList.toggle("scrolled",scrollY>24)}
addEventListener("scroll",onScroll,{passive:true});onScroll();
if(menu){menu.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){menu.classList.remove("open")})})}
addEventListener("keydown",function(e){if(e.key==="Escape"&&menu)menu.classList.remove("open")});
var revealEls=document.querySelectorAll(".hero>div,.panel,.shead,.exhibit,.docket,.lesson,.node,.faq details,.page .card");
if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
 revealEls.forEach(function(el){el.classList.add("reveal")});
 var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}})},{threshold:.08,rootMargin:"0px 0px -4% 0px"});
 revealEls.forEach(function(el){io.observe(el)});
 // Safety: never leave content hidden on fast scroll or odd viewport.
 setTimeout(function(){revealEls.forEach(function(el){el.classList.add("in")})},2600);
}
})();

/* v3 smooth + audit fixes */
(function(){
"use strict";
function $(s){return document.querySelector(s)}
function toast(msg){var t=$("#toast");if(!t)return;t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("show")},3400)}
var burger=$("#burger"),menu=$("#menu");
if(burger&&menu){burger.setAttribute("aria-expanded","false");burger.addEventListener("click",function(){var open=menu.classList.contains("open");burger.classList.toggle("open",open);burger.setAttribute("aria-expanded",open?"true":"false");burger.textContent=open?"✕":"☰"});menu.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){burger.classList.remove("open");burger.setAttribute("aria-expanded","false");burger.textContent="☰"})});addEventListener("keydown",function(e){if(e.key==="Escape"){burger.classList.remove("open");burger.setAttribute("aria-expanded","false");burger.textContent="☰"}})}
document.querySelectorAll(".seg button").forEach(function(b){b.setAttribute("aria-pressed",b.classList.contains("on")?"true":"false");b.addEventListener("click",function(){document.querySelectorAll(".seg button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")})})});
document.querySelectorAll(".tog").forEach(function(row){row.addEventListener("click",function(e){if(e.target.closest(".sw"))return;var sw=row.querySelector(".sw");if(sw)sw.click()})});
document.querySelectorAll('input[type="range"]').forEach(function(r){function fill(){var min=Number(r.min||0),max=Number(r.max||100);r.style.setProperty("--fill",((r.value-min)/(max-min)*100)+"%")}r.addEventListener("input",fill);fill()});
document.querySelectorAll(".exhibit,.docket,.card").forEach(function(c){c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect();c.style.setProperty("--mx",((e.clientX-r.left)/r.width*100)+"%");c.style.setProperty("--my",((e.clientY-r.top)/r.height*100)+"%")},{passive:true})});
/* stagger reveal */
document.querySelectorAll(".reveal").forEach(function(el,i){el.style.setProperty("--rd",((i%4)*0.07)+"s")});
/* nav spy */
var spyLinks={};document.querySelectorAll('.links a[href^="#"]').forEach(function(a){spyLinks[a.getAttribute("href").slice(1)]=a});
if("IntersectionObserver" in window){var spy=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting&&spyLinks[en.target.id]){document.querySelectorAll(".links a").forEach(function(a){a.classList.remove("on")});spyLinks[en.target.id].classList.add("on")}})}, {rootMargin:"-38% 0px -52% 0px"});["learn","studio","court","passport"].forEach(function(id){var el=document.getElementById(id);if(el)spy.observe(el)})}
/* back to top */
var bt=document.createElement("button");bt.className="backtop";bt.type="button";bt.setAttribute("aria-label","Back to top");bt.textContent="↑";document.body.appendChild(bt);
bt.addEventListener("click",function(){scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})});
addEventListener("scroll",function(){bt.classList.toggle("show",scrollY>720)},{passive:true});
/* stats skeleton + count up */
["stAgents","stCourt","stReceipts"].forEach(function(id){var el=document.getElementById(id);if(!el)return;el.classList.add("loading");
 var mo=new MutationObserver(function(){var v=parseInt(el.textContent,10);if(isNaN(v))return;mo.disconnect();el.classList.remove("loading");
  if(matchMedia("(prefers-reduced-motion: reduce)").matches||v===0){el.textContent=v;return}
  var start=performance.now();(function tick(t){var p=Math.min(1,(t-start)/700);el.textContent=Math.round(v*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)})(start);
 });mo.observe(el,{childList:true,characterData:true,subtree:true});
 setTimeout(function(){el.classList.remove("loading")},6000);
});
/* Enter submits */
[["passportId","loadPassport"],["courtCa","runCourt"],["agentName","createAgent"]].forEach(function(pair){var i=document.getElementById(pair[0]),b=document.getElementById(pair[1]);if(i&&b)i.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();b.click()}})});
/* share only after real verdict */
var share=$("#shareCourt");
if(share)share.addEventListener("click",function(e){if(!document.querySelector(".verdict span[class^=on-]")){e.stopImmediatePropagation();e.preventDefault();toast("Run Court first, then share verdict")}},true);
/* court input audit */
var run=$("#runCourt");
if(run)run.addEventListener("click",function(e){
 var amt=Number(($("#courtAmount")||{}).value||0),thesis=(($("#courtThesis")||{}).value||"").trim();
 if(!(amt>0)){e.stopImmediatePropagation();toast("Enter an amount above zero");return}
 if(thesis.length<8){e.stopImmediatePropagation();toast("State a thesis in one sentence");var t=$("#courtThesis");if(t)t.focus()}
},true);
/* clipboard fallback */
if(!navigator.clipboard){document.addEventListener("click",function(e){var b=e.target.closest("#copyPair,#deployTg,[data-copy]");if(!b)return;
 var txt=b.getAttribute("data-copy")||"";try{var a=JSON.parse(localStorage.getItem("cognitive-agent")||"null");if(a)txt=a.telegramPairingCode||a.pairingCode||txt}catch(err){}
 if(txt){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy")}catch(err){}ta.remove()}
},true)}
/* prefetch protocol pages on idle */
if(location.hostname==="cognitive.ink"&&"requestIdleCallback" in window)requestIdleCallback(function(){["/docs","/whitepaper"].forEach(function(u){var l=document.createElement("link");l.rel="prefetch";l.href=u;document.head.appendChild(l)})});
})();

/* v4 mandate compiler + sealed ledger + receipt verifier */
(function(){
"use strict";
var API="https://cognitive-api.houseartbase.workers.dev";
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function toast(m){var t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("show")},3400)}
/* Mandate compiler live preview */
var grid=$("#compiledGrid");
function compile(){
 if(!grid)return;
 var name=(($("#agentName")||{}).value||"").trim()||"Your agent";
 var mandate=(($("#mandate")||{}).value||"").trim();
 var max=((Number(($("#maxPos")||{}).value||4))/100).toFixed(2);
 var conf=($("#confReq")||{}).value||70;
 var clone=!($("#swClone")&&$("#swClone").classList.contains("off"));
 var human=!($("#swHuman")&&$("#swHuman").classList.contains("off"));
 var nogo=!($("#swNogo")&&$("#swNogo").classList.contains("off"));
 var chips=[
  "<b>AGENT</b> "+esc(name),
  "<b>MAX</b> "+max+" ETH / decision",
  "<b>CONFIDENCE</b> ≥ "+conf+"%",
  clone?"<b>CLONE SHIELD</b> block lookalikes":"<b>CLONE SHIELD</b> off",
  human?"<b>HUMAN</b> approval above limit":"<b>HUMAN</b> no approval gate",
  nogo?"<b>NO-GO</b> restraint scored":"<b>NO-GO</b> not scored",
  mandate.length>=12?"<b>THESIS</b> required, sealed":"<b>THESIS</b> write mandate to compile"
 ];
 grid.innerHTML=chips.map(function(c,i){return '<span style="animation-delay:'+(i*0.05)+'s">'+c+"</span>"}).join("");
 var note=$("#compiledNote");
 if(note)note.textContent=mandate.length>=12
  ?"Compiled. Court will enforce every chip above before "+name+" can act."
  :"Plain words become enforceable checks before your agent can act.";
 /* draft persistence, device only */
 try{localStorage.setItem("cognitive-draft",JSON.stringify({name:($("#agentName")||{}).value||"",mandate:mandate}))}catch(e){}
}
["agentName","mandate","maxPos","confReq"].forEach(function(id){var el=document.getElementById(id);if(el)el.addEventListener("input",compile)});
["swClone","swHuman","swNogo"].forEach(function(id){var el=document.getElementById(id);if(el)el.addEventListener("click",function(){setTimeout(compile,0)})});
try{var d=JSON.parse(localStorage.getItem("cognitive-draft")||"null");
 if(d){if(d.name&&$("#agentName")&&!$("#agentName").value)$("#agentName").value=d.name;
       if(d.mandate&&$("#mandate")&&!$("#mandate").value)$("#mandate").value=d.mandate;}}catch(e){}
compile();
/* Sealed ledger live distribution */
function ledger(){
 fetch(API+"/state").then(function(r){return r.json()}).then(function(j){
  var v=j.verdicts||{};var p=v.pass||0,h=v.hold||0,b=v.block||0,total=p+h+b;
  function set(id,val){var el=$(id);if(el)el.textContent=val}
  set("#lgPassN",p);set("#lgHoldN",h);set("#lgBlockN",b);
  if(j.ruleVersion)set("#ledgerRule",String(j.ruleVersion).toUpperCase());
  var cv=$("#caseVerdicts");if(cv)cv.textContent="VERDICTS · "+total+" SEALED";
  requestAnimationFrame(function(){
   if($("#lgPass"))$("#lgPass").style.width=(total?p/total*100:0)+"%";
   if($("#lgHold"))$("#lgHold").style.width=(total?h/total*100:0)+"%";
   if($("#lgBlock"))$("#lgBlock").style.width=(total?b/total*100:0)+"%";
  });
 }).catch(function(){var cv=$("#caseVerdicts");if(cv)cv.textContent="VERDICTS · LEDGER OFFLINE"});
}
if($("#lgPass"))ledger();
var run=$("#runCourt");if(run)run.addEventListener("click",function(){setTimeout(ledger,2600)});
/* Receipt verifier */
var load=$("#loadReceipt");
function verify(){
 var id=(($("#receiptId")||{}).value||"").trim().toUpperCase();
 if(!/^RCP-[A-Z0-9]{4,}$/.test(id)){toast("Paste a receipt ID like RCP-XXXXXXXX");return}
 load.disabled=true;load.textContent="Reading record…";
 fetch(API+"/receipt?id="+encodeURIComponent(id)).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||("HTTP "+r.status));return j})})
 .then(function(j){
  var r=j.receipt||j;var args=r.arguments||{};
  $("#receiptResult").classList.add("show");
  $("#receiptVerifyBody").innerHTML=
   "<b>Receipt "+esc(r.id||id)+" · "+esc(r.verdict||"")+"</b>"+
   "<div class='mono'>HASH · "+esc(r.hash||"")+"<br>ACTION · "+esc(r.action||"")+" · "+esc(r.amountEth!=null?r.amountEth+" ETH":"")+" · CONFIDENCE "+esc(r.confidence!=null?r.confidence+"%":"")+
   (r.token&&r.token.symbol?"<br>TOKEN · $"+esc(r.token.symbol):"")+
   "<br>CONTRACT · "+esc(r.contractAddress||"")+"<br>SEALED · "+esc(r.createdAt||"")+"</div>"+
   (r.thesis?"<p style='margin-top:12px'><b>Thesis.</b> "+esc(r.thesis)+"</p>":"")+
   (args.skeptic?"<p style='margin-top:8px'><b>Skeptic.</b> "+esc(args.skeptic)+"</p>":"")+
   (args.riskJudge?"<p style='margin-top:8px'><b>Risk Judge.</b> "+esc(args.riskJudge)+"</p>":"");
  toast("Receipt verified from public record");
 }).catch(function(e){toast("Receipt not found: "+e.message)})
 .finally(function(){load.disabled=false;load.textContent="Verify receipt"});
}
if(load)load.addEventListener("click",verify);
var ri=$("#receiptId");if(ri)ri.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();verify()}});
var cp=$("#copyReceipt");if(cp)cp.addEventListener("click",function(){
 var id=(($("#receiptId")||{}).value||"").trim();if(!id){toast("Paste a receipt ID first");return}
 if(navigator.clipboard)navigator.clipboard.writeText(id);toast("Receipt ID copied");
});
})();
