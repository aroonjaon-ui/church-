/*SITE*/
(function(){const K="glm_users",SK="glm_session",w=window;let mem={},ms=null;
const rd=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return k===SK?ms:mem}};
const wr=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){if(k===SK)ms=v;else mem=v}};
async function hs(pw,salt){const s=salt+pw;if(w.crypto&&crypto.subtle){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){}}let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return "d"+h}
const rs=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
const GA=w.GA={session:()=>rd(SK,null),
paint(){const s=GA.session();document.documentElement.dataset.auth=s?"in":"out";document.querySelectorAll("[data-un]").forEach(e=>e.textContent=s?s.name.split(" ")[0]:"")},
async signup(name,email,pw){email=email.trim().toLowerCase();
if(w.GLM_SB&&GLM_SB.enabled){const r=await GLM_SB.signUp(email,pw,name.trim());if(!r.session)throw new Error("confirm");GA.start(name.trim(),email);return}
const u=rd(K,{});if(u[email])throw new Error("exists");const salt=rs();u[email]={name:name.trim(),salt,hash:await hs(pw,salt)};wr(K,u);GA.start(name.trim(),email)},
async login(email,pw){email=email.trim().toLowerCase();
if(w.GLM_SB&&GLM_SB.enabled){const d=await GLM_SB.signIn(email,pw);const u=d.user||{};GA.start((u.user_metadata&&u.user_metadata.name)||email.split("@")[0],email);return}
const u=rd(K,{})[email];if(!u||u.hash!==await hs(pw,u.salt))throw new Error("bad");GA.start(u.name,email)},
start(name,email){wr(SK,{name,email});GA.paint()},
logout(){if(w.GLM_SB&&GLM_SB.enabled)GLM_SB.signOut().catch(()=>{});wr(SK,null);GA.paint();GA.go("home")},
go(p){const t=(p==="home"||!p)?"index":p;location.href=t.endsWith(".html")?t:t+".html"}};
GA.open=function(next){if(document.getElementById("am"))return;GA.next=next||"app";
const d=document.createElement("div");d.className="am";d.id="am";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","Sign up or log in");
d.innerHTML='<div class="am-card cb cloud"><button class="am-x" type="button" aria-label="Close">\u2715</button><div class="eye">Greater Light Mission</div><h2 class="emb am-t">Get Involved</h2><p class="am-s">Create an account or log in to open the app.</p><div class="jn-tabs"><button type="button" data-m="up" class="on">Sign up</button><button type="button" data-m="in">Log in</button></div><button type="button" class="am-admin" id="amAdmin">Admin login →</button><form novalidate><div data-f="n"><label for="am-n">Full name</label><input id="am-n" autocomplete="name" maxlength="80"></div><label for="am-e">Email</label><input id="am-e" type="email" autocomplete="email" maxlength="120"><label for="am-p">Password</label><input id="am-p" type="password" autocomplete="new-password" maxlength="100"><div data-f="c"><label for="am-c">Confirm password</label><input id="am-c" type="password" autocomplete="new-password" maxlength="100"></div><label class="am-sh"><input type="checkbox" id="am-s"> Show passwords</label><div class="rg-err am-err" role="alert"></div><button class="cy-btn am-go" type="submit">Create account</button></form><p class="am-note">Your account is saved securely with Supabase.</p></div>';
document.body.appendChild(d);document.body.style.overflow="hidden";
let mode="up";const $=s=>d.querySelector(s),er=$(".am-err");
const esc=e=>{if(e.key==="Escape")close()};
function close(){d.remove();document.body.style.overflow="";document.removeEventListener("keydown",esc)}
document.addEventListener("keydown",esc);
d.addEventListener("click",e=>{if(e.target===d||e.target.closest(".am-x"))close()});
function tab(m){mode=m;d.querySelectorAll(".jn-tabs button").forEach(b=>b.classList.toggle("on",b.dataset.m===m));$('[data-f="n"]').hidden=m!=="up";$('[data-f="c"]').hidden=m!=="up";$(".am-go").textContent=m==="up"?"Create account":"Log in";er.textContent="";$("#am-p").autocomplete=m==="up"?"new-password":"current-password"}
d.querySelectorAll(".jn-tabs button").forEach(b=>b.onclick=()=>tab(b.dataset.m));
$("#am-s").onchange=e=>{const t=e.target.checked?"text":"password";$("#am-p").type=t;$("#am-c").type=t};
$("#amAdmin").onclick=()=>{close();location.href="admin.html"};
$("form").addEventListener("submit",async e=>{e.preventDefault();er.textContent="";const n=$("#am-n").value,em=$("#am-e").value,pw=$("#am-p").value;
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.trim())){er.textContent="Please enter a valid email address.";return}
if(mode==="up"){if(n.trim().length<2){er.textContent="Please enter your full name.";return}if(pw.length<8){er.textContent="Password must be at least 8 characters.";return}if(pw!==$("#am-c").value){er.textContent="Passwords do not match.";return}}else if(!pw){er.textContent="Please enter your password.";return}
try{if(mode==="up")await GA.signup(n,em,pw);else{await GA.login(em,pw);if(w.GLM_SB&&GLM_SB.enabled){let adm=false;try{adm=await GLM_SB.isAdmin()}catch(e){}if(adm){close();location.href="admin.html";return}}}const nx=GA.next;close();GA.go(nx)}catch(x){er.textContent=x.message==="confirm"?"Account created. Please confirm your email, then log in.":x.message==="exists"?"An account with this email already exists. Please log in.":(x.message||"Could not sign in. Check your email and password.")}});
tab("up");if(!matchMedia("(pointer:coarse)").matches)setTimeout(()=>$("#am-n").focus(),60)};
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a");if(!a||GA.session())return;const hr=a.getAttribute("href")||"";if(a.hasAttribute("data-join")||/(^|\/)app(\.html)?(\?.*)?$/.test(hr)||hr==="#app"){e.preventDefault();GA.open("app")}},true);
document.documentElement.dataset.auth=GA.session()?"in":"out";
let io=null;if("IntersectionObserver" in w&&!matchMedia("(prefers-reduced-motion:reduce)").matches)io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.08});
w.glmReveal=function(root){root=root||document;const sel=".cy-hd,.cy-greet,.cy-qa .qa,.cy-wel,.cy-svc,.cy-h,.cy-qa .qa,.sc3,.cy-card,.ev3,.sp2 h1,.sp2 .lead,.live,.srch,.chips,.aibox,.rw,.dh,.jn-card,.mission h1,.mission .gl,.mission .ms,.mission li,.mission .cols>div:last-child,.mission h3,.mission .mf";let i=0;
root.querySelectorAll(sel).forEach(e=>{e.classList.add("rv");e.style.setProperty("--d",(i++%9)*70+"ms");e.classList.remove("in");if(io)io.observe(e);else e.classList.add("in")})};
document.addEventListener("DOMContentLoaded",async()=>{
if(w.GLM_SB&&GLM_SB.enabled){try{const u=await GLM_SB.user();if(u&&!GA.session())GA.start((u.user_metadata&&u.user_metadata.name)||u.email.split("@")[0],u.email)}catch(e){}}
GA.paint();glmReveal(document);
const sq=new URLSearchParams(location.search).get("signin");
if(sq&&!GA.session())GA.open(/^[a-z]+$/.test(sq)?sq:"app");
const mb=document.getElementById("mbtn"),sh=document.getElementById("msheet");
if(mb&&sh){mb.onclick=()=>{sh.hidden=!sh.hidden};document.addEventListener("click",e=>{if(!sh.hidden&&!sh.contains(e.target)&&!mb.contains(e.target))sh.hidden=true});sh.addEventListener("click",e=>{if(e.target.closest("a"))sh.hidden=true})}
document.querySelectorAll("#lout,#tlo,#lo2").forEach(b=>b.onclick=e=>{e.preventDefault();if(sh)sh.hidden=true;GA.logout()})})})();
