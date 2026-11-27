
const P=["images/pastor-1.jpg", "images/pastor-2.jpg", "images/pastor-3.jpg"];
const SP=[["Dr. James Okoro","Senior Pastor"],["Pastor Sarah Adeleke","Youth & Worship"],["Pastor Emmanuel Kalu","Bible Study"]];
const S=[["Walking in Faith", 0, "Oct 20", "32 min", "Live", "2 Corinthians 5:7", "Faith is not the absence of questions. It is choosing to trust God one step at a time, even when the road ahead is unclear.", ["Trust God beyond what you can see", "Obey in the small, everyday things", "Walk together in community"]], ["Hope in Every Season", 1, "Oct 16", "24 min", "New Series", "Romans 15:13", "Every season of life, joyful or hard, is held by a God who gives hope that does not run out.", ["Hope is anchored in God, not in circumstances", "Seasons change, His promises do not", "Share your hope with someone who needs it"]], ["Grace for Today", 2, "Oct 18", "18 min", "On Demand", "Lamentations 3:22-23", "God's mercies are new every morning. Today's grace is enough for today's challenges.", ["Receive grace before trying to earn it", "Extend the same grace to others", "Start each day with gratitude"]], ["Light in Dark Places", 0, "Oct 13", "41 min", "On Demand", "John 1:5", "Darkness is real, but it has never overcome the light. We are called to carry that light into hard places.", ["Light shines brightest in the dark", "Bring hope to your community", "Stay close to the source of light"]], ["Worship as a Lifestyle", 1, "Oct 9", "28 min", "New Series", "Romans 12:1", "Worship is more than a song on Sunday. It is offering our whole lives to God every day.", ["Worship in work, family and rest", "Let gratitude shape your attitude", "Make room for daily devotion"]], ["The Power of Prayer", 2, "Oct 11", "35 min", "On Demand", "Philippians 4:6-7", "Prayer replaces anxiety with peace. We bring everything to God, and He guards our hearts.", ["Pray about everything, worry about nothing", "Be thankful as you ask", "Listen as much as you speak"]], ["Faith That Moves Mountains", 0, "Oct 6", "38 min", "On Demand", "Matthew 17:20", "Even small faith, placed in a great God, can move what seems immovable.", ["Faith is measured by its object, not its size", "Take the first step in obedience", "Keep believing while you wait"]], ["Serving with Compassion", 1, "Oct 2", "22 min", "On Demand", "Matthew 25:35-40", "When we serve people in need, we serve Christ Himself. Compassion turns belief into action.", ["See people the way Jesus does", "Serve humbly and consistently", "Give generously with a joyful heart"]], ["Rooted in Scripture", 2, "Sep 27", "30 min", "On Demand", "Psalm 1:1-3", "A life rooted in God's word is like a tree planted by water: steady, fruitful and resilient.", ["Make Scripture a daily habit", "Meditate, not just read", "Let the word shape your decisions"]]];
let f="All",cur=0,tab="read";const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const im=s=>esc(s[9]||P[s[1]]); // admin-chosen cover image, with built-in fallback

/* Supabase sync: server rows replace the built-in list; audio is item 9, image is item 10. */
function syncSermons(rows){
 if(!rows||!rows.length)return;
 const next=rows.map(r=>{
  let idx=SP.findIndex(x=>x[0].toLowerCase()===String(r.speaker||"").trim().toLowerCase());
  if(idx<0){SP.push([r.speaker||"Speaker","Speaker"]);P.push("images/pastor.jpg");idx=SP.length-1}
  return [r.title,idx,r.label_date||"",r.length||"",r.tag||"On Demand",r.scripture||"",r.summary||"",r.key_points||[],r.audio_url||"",r.image_url||""];
 });
 S.length=0;next.forEach(x=>S.push(x));
 refreshNotes();closeS();f="All";drawS();updateLive();
}
function updateLive(){
 const b=$("liveB");if(!b)return;
 const i=S.findIndex(s=>s[4]==="Live");
 if(i<0){b.hidden=true;return}
 const s=S[i];b.hidden=false;
 b.innerHTML='<div class="sr"><img src="'+im(s)+'" alt="'+esc(SP[s[1]][0])+'"></div><div class="t"><span class="tag blink">Live Now</span><h3>'+esc(s[0])+'</h3><p>'+esc(SP[s[1]][0])+' • '+esc(SP[s[1]][1])+'</p></div><span class="jl">Open sermon ▸</span>';
 b.onclick=()=>openS(i);
}
async function loadRemote(){
 if(!window.GLM_SB||!GLM_SB.enabled)return;
 try{const rows=await GLM_SB.getSermons();if(rows&&rows.length)syncSermons(rows)}catch(e){}
}
const RQ=["Where is God inviting you to take the next step this week?","Who can you encourage with what you heard?"],PR="Lord, thank You for Your word. Help us to live it out in faith, hope and love. Amen.";
function md(s){const a=SP[s[1]];return "# "+s[0]+"\n\n**Speaker:** "+a[0]+" ("+a[1]+")  \n**Date:** "+s[2]+"  \n**Length:** "+s[3]+"  \n**Scripture:** "+s[5]+"\n\n## Summary\n\n"+s[6]+"\n\n## Key points\n\n"+s[7].map((x,i)=>(i+1)+". "+x).join("\n")+"\n\n## Reflection questions\n\n"+RQ.map((x,i)=>(i+1)+". "+x).join("\n")+"\n\n## Closing prayer\n\n"+PR+"\n\n---\nGreater Light Mission | Sample text, replace with the full sermon notes.\n"}
function drawS(){const q=$("q").value.toLowerCase();$("chips").innerHTML=["All","Live","New Series","On Demand"].map(c=>'<button data-f="'+c+'" class="'+(c===f?"on":"")+'">'+c+'</button>').join("");
const r=S.map((s,i)=>[s,i]).filter(([s])=>(f==="All"||s[4]===f)&&(s[0]+SP[s[1]][0]).toLowerCase().includes(q));
$("smg").innerHTML=r.length?r.map(([s,i])=>'<article class="rw rv" data-i="'+i+'"><div class="sr"><img src="'+im(s)+'" alt=""></div><div class="inf"><span class="tag'+(s[4]==="Live"?" blink":"")+'">'+s[4]+'</span><h3>'+s[0]+'</h3><p>'+SP[s[1]][0]+' • '+SP[s[1]][1]+'</p><small>'+s[2]+' • '+s[3]+'</small></div><span class="pl">▶</span></article>').join(""):'<div class="none">No sermons found</div>';window.glmReveal&&glmReveal($("smg"))}
function readH(s){return '<article class="rd"><p class="sc">'+s[5]+'</p><h3>Summary</h3><p>'+s[6]+'</p><h3>Key points</h3><ol>'+s[7].map(x=>'<li>'+x+'</li>').join("")+'</ol><h3>Reflection questions</h3><ol>'+RQ.map(x=>'<li>'+x+'</li>').join("")+'</ol><h3>Closing prayer</h3><p>'+PR+'</p><p class="hint">Sample text. Replace with the full sermon notes.</p></article>'}
function drawD(){const s=S[cur],a=SP[s[1]];$("smDet").innerHTML='<button class="back" id="bk">\u2190 All sermons</button><div class="dh"><div class="sr"><img src="'+im(s)+'" alt=""></div><div><span class="tag'+(s[4]==="Live"?" blink":"")+'">'+s[4]+'</span><h2>'+s[0]+'</h2><p>'+a[0]+' \u2022 '+a[1]+'</p><small>'+s[2]+' \u2022 '+s[3]+' \u2022 '+s[5]+'</small></div></div><div class="tabs"><button data-t="read" class="'+(tab==="read"?"on":"")+'">Read</button><button data-t="listen" class="'+(tab==="listen"?"on":"")+'">Listen</button><button data-t="ai" class="'+(tab==="ai"?"on":"")+'">\u2728 Ask AI</button></div>'+(tab==="read"?readH(s):tab==="listen"?'<div class="lis"><audio controls preload="none"'+(s[8]?' src="'+esc(s[8])+'"':'')+'></audio><p class="hint">'+(s[8]?'Audio from the church archive.':'The audio recording has not been uploaded yet.')+'</p></div>':aiH(s))+(tab==="ai"?'':'<div class="acts"><button class="btn" id="dl">Download (.md)</button><button class="btn ghost" id="cp">Copy text</button></div><p class="hint" id="ms">Saves as a Markdown file you can open in VS Code or any code editor.</p>');
$("bk").onclick=closeS;$("smDet").querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;drawD()});if(tab==="ai")bindAI();else{$("dl").onclick=dl;$("cp").onclick=cp}window.glmReveal&&glmReveal($("smDet"))}
function openS(i,t){cur=i;tab=t||"read";$("smList").hidden=true;$("smDet").hidden=false;drawD();window.scrollTo(0,0)}
function closeS(){$("smList").hidden=false;$("smDet").hidden=true}
async function dl(){const s=S[cur],fn=s[0].toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+".md";try{const d=window.claude&&await claude.use("downloads");if(d){await d.save({filename:fn,data:md(s)})}else{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([md(s)],{type:"text/markdown"}));a.download=fn;document.body.appendChild(a);a.click();a.remove()}$("ms").textContent="Saved "+fn+". Right-click it and choose Open with, then Visual Studio Code."}catch(e){$("ms").textContent=(e&&e.code==="declined")?"Download cancelled.":"Download is not available here. Use Copy text and paste into your editor."}}
async function cp(){const t=md(S[cur]);try{await navigator.clipboard.writeText(t);$("ms").textContent="Copied. Paste it into VS Code or any editor."}catch(e){const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");$("ms").textContent="Copied. Paste it into VS Code or any editor."}catch(x){$("ms").textContent="Copy is blocked here."}a.remove()}}
$("chips").onclick=e=>{const b=e.target.closest("button");if(b){f=b.dataset.f;drawS()}};
$("smg").onclick=e=>{const a=e.target.closest(".rw");if(a)openS(+a.dataset.i)};
$("liveB").onclick=()=>openS(0);$("q").oninput=drawS;drawS();loadRemote();

const OK="AI can make mistakes. For personal counsel, please speak with a pastor.",NOAI="AI is not connected here, so this answer comes from our sermon notes. For personal counsel, please speak with a pastor.";
const SYS="You are the friendly assistant of Greater Light Mission, a church. Answer questions about the sermon the visitor is reading, the Bible, Christian faith and the church in a warm, simple tone, in under 150 words. Use the sermon notes below and name the sermon when relevant. Give Bible references for scripture questions. Do not give medical, legal or crisis advice: gently encourage the person to speak with a pastor or emergency services. If you do not know something about the church (times, address, fees), say so and point to the Events page or the church office. Never invent facts about the church.\n\nCHURCH FACTS: The pastor is Pastor Wealth Ovie Akharovwiyor. Vision: to reach the unreached with the gospel of our Lord Jesus Christ, turning men from darkness to light, and from the power of Satan unto God, that they may receive forgiveness of sins and an inheritance among those who are sanctified. Mission: To make Christ known to the nations as the true Light of the world; to proclaim the gospel of His death, burial, and resurrection; to turn men from darkness to light and from the power of Satan unto God; to establish believers in the knowledge of their salvation, righteousness, and inheritance in Christ; and to gather, teach, equip, and send believers forth as witnesses of the gospel through the ministry of the Word, prayer, fellowship, and discipleship.\n\nSERMON NOTES:\n"+S.map(s=>s[0]+" by "+SP[s[1]][0]+" ("+s[2]+", "+s[3]+"), "+s[5]+". "+s[6]+" Key points: "+s[7].join("; ")).join("\n");
let SYS_NOTES=SYS;
function refreshNotes(){
 const head=String(SYS).split("SERMON NOTES:\n")[0];
 SYS_NOTES=head+"SERMON NOTES:\n"+S.map(s=>s[0]+" by "+SP[s[1]][0]+" ("+s[2]+", "+s[3]+"), "+s[5]+". "+s[6]+" Key points: "+s[7].join("; ")).join("\n");
}
const FAQ=[[/service|worship time|what time|when do you meet/,"Services and events are listed on the Events page, including Sunday Service."],[/youth/,"Youth Night is for ages 13-18. See the Events page for the date and time."],[/outreach|volunteer/,"Community Outreach serves local neighborhoods with food and supplies. See the Events page for the next one."],[/give|donat|tithe|offering/,"You will find the Give section inside the app."],[/join|member|sign ?up|new here/,"Tap Get Involved on the home page to join us and open the app."]];
function localAns(q,s){const l=q.toLowerCase();
if(/summar|main (message|point)|what is this|about this/.test(l))return s[0]+" ("+s[5]+"): "+s[6];
if(/key point|points|takeaway|lesson/.test(l))return "Key points from "+s[0]+":\n"+s[7].map((x,i)=>(i+1)+". "+x).join("\n");
if(/apply|practice|this week|live out|action/.test(l))return "To apply this week:\n"+s[7].map((x,i)=>(i+1)+". "+x).join("\n")+"\n\nReflect: "+RQ[0];
if(/scripture|verse|passage|bible|explain/.test(l))return "The scripture for this sermon is "+s[5]+". "+s[6]+" Read the full passage in your Bible to see it in context.";
for(const f of FAQ)if(f[0].test(l))return f[1];
const st=new Set(["what","about","which","sermon","talks","talk","this","that","does","with","from","have","your","please","pastor","church","tell","message","main","how","can","the","and","for","are","you"]);
const w=l.replace(/[^a-z ]/g," ").split(/\s+/).filter(x=>x.length>3&&!st.has(x));let best=null,bs=0;
S.forEach(t=>{const tx=(t[0]+" "+t[5]+" "+t[6]+" "+t[7].join(" ")+" "+SP[t[1]][0]).toLowerCase();let sc=0;w.forEach(x=>{if(tx.includes(x))sc+=t[0].toLowerCase().includes(x)?3:1});if(sc>bs){bs=sc;best=t}});
if(best&&bs>0)return "That sounds like "+best[0]+" by "+SP[best[1]][0]+" ("+best[5]+"): "+best[6];
return "I could not find that in the sermon notes. Try asking about this sermon's message, key points or scripture, or speak with one of our pastors.";}
function aiH(s){return '<div class="aibox cb cloud" id="ai"><div class="ai-h"><span class="ic3 sm">\u2728</span><div><b>Ask about this sermon</b><small>'+s[0]+' \u2022 '+SP[s[1]][0]+'</small></div></div><div class="ai-log" id="ail" aria-live="polite"></div><div class="ai-chips" id="aic"><button>Summarize this sermon</button><button>What are the key points?</button><button>How can I apply this this week?</button><button>Explain '+s[5]+'</button></div><div class="ai-in"><input id="aiq" placeholder="Ask a question about this sermon" maxlength="400"><button class="cy-btn" id="aib">Ask</button></div><small class="hint" id="aiw">'+OK+'</small></div>'}
const AIS={};
function bindAI(){const st=AIS[cur]||(AIS[cur]={m:[],h:[],mode:""}),g=$("ail"),s0=S[cur];let busy=false;
function add(r,t){const d=document.createElement("div");d.className="ai-m "+r;d.textContent=t;g.appendChild(d);g.scrollTop=g.scrollHeight;return d}
if(!st.m.length)st.m.push(["a","Hello! Ask me anything about \u201c"+s0[0]+"\u201d: its message, key points, scripture or how to apply it."]);
st.m.forEach(x=>add(x[0],x[1]));if(st.mode==="local")$("aiw").textContent=NOAI;
async function ask(q){q=q.trim();if(!q||busy)return;busy=true;$("aiq").value="";add("u",q);st.m.push(["u",q]);const b=add("a","Thinking...");b.classList.add("think");
const msgs=[{role:"user",content:SYS_NOTES+"\n\nThe visitor is reading the sermon \u201c"+s0[0]+"\u201d by "+SP[s0[1]][0]+". Focus your answer on this sermon unless they ask about something else."},{role:"assistant",content:"Understood. How can I help?"}].concat(st.h.slice(-6),[{role:"user",content:q}]);
let out="";try{const sm=window.claude&&await claude.use("sample");
if(sm){const r=await sm(msgs,{cache:false,modelTier:"quick",onText:({text})=>{b.textContent=text}});out=r.text||b.textContent;st.mode="ai"}
else if(window.GLM_AI_ENDPOINT){const r=await fetch(window.GLM_AI_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:msgs})});const j=await r.json();out=j.text||"";st.mode="ai"}}catch(e){out=""}
if(!out){out=localAns(q,s0);st.mode="local"}
b.classList.remove("think");b.textContent=out;st.m.push(["a",out]);st.h.push({role:"user",content:q},{role:"assistant",content:out});
const w=$("aiw");if(w)w.textContent=st.mode==="ai"?OK:NOAI;busy=false}
$("aib").onclick=()=>ask($("aiq").value);$("aiq").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();ask(e.target.value)}});
$("aic").onclick=e=>{const b=e.target.closest("button");if(b)ask(b.textContent)}}

