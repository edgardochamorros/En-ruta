/* EN RUTA - COMUNIDAD */
(() => {
"use strict";
if (window.__ENRUTA_COMMUNITY__) return;
window.__ENRUTA_COMMUNITY__ = true;
function start() {
 const app=window.ENRUTA, home=document.querySelector("#inicio > .container");
 if(!app||!home)return;
 let page=document.getElementById("community-page"), db=null, user=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;',"'":"&#39;"}[c]));
 const css=document.createElement("style");
 css.textContent="#community-page{max-width:650px;margin:auto;padding:18px 18px 110px}.cm-hero,.cm-panel{padding:18px;margin:14px 0;border:1px solid rgba(0,217,255,.25);border-radius:18px;background:linear-gradient(145deg,#102a4a,#07111f)}.cm-kicker,.cm-muted{color:#91a7c2}.cm-kicker{color:#00d9ff;font-size:11px;letter-spacing:3px}.cm-hero h1{font-size:30px;margin:10px 0}.cm-panel h2{font-size:16px}.cm-field{display:block;width:100%;padding:12px;margin:8px 0 12px;border:1px solid rgba(0,217,255,.3);border-radius:10px;background:#07111f;color:white}.cm-label{font-size:12px;color:#a9bfd6}.cm-btn{width:100%;padding:13px;margin:6px 0;border:1px solid #00d9ff;border-radius:11px;background:linear-gradient(100deg,#087bff,#00aeca);color:white;font-weight:bold}.cm-secondary{background:#10243b}.cm-card{padding:14px;margin:10px 0;border:1px solid rgba(100,166,220,.2);border-radius:14px;background:#081526}.cm-chip{display:inline-block;padding:4px 8px;margin:4px;border-radius:20px;background:#10334a;color:#7deaff;font-size:10px}.cm-msg{padding:11px;border-radius:10px;background:#10243b;color:#9edfff;font-size:12px}.cm-error{color:#ff9eaa}.cm-row{display:flex;gap:8px}.cm-row>*{min-width:0;flex:1}";
 document.head.appendChild(css);
 if(!page){page=document.createElement("section");page.id="community-page";page.hidden=true;document.querySelector("#inicio").appendChild(page);}
 const notice=m=>{const el=page.querySelector("#cm-message");if(el){el.textContent=m;el.hidden=false;}};
 async function connect(){db=await window.ENRUTA_SUPABASE_READY;const r=await db.auth.getUser();user=r.data.user||null;}
 function show(on){home.style.display=on?"none":"";page.hidden=!on;}
 async function render(){
  page.innerHTML='<div class="cm-hero"><div class="cm-kicker">RUTA 360 / MÓDULO</div><h1>👥 Comunidad</h1><p class="cm-muted">Conecta con otros conductores y organiza salidas en grupo.</p><span class="cm-chip">GRUPOS DE RUTA</span><span class="cm-chip">INVITACIONES</span></div><div id="cm-auth"></div><div id="cm-main"></div><div id="cm-message" class="cm-msg" hidden></div><p class="cm-muted" style="text-align:center;font-size:10px">RUTA 360 © 2026<br>TECNOLOGÍA PARA CADA KILÓMETRO</p>';
  try{await connect();}catch(e){page.querySelector("#cm-main").innerHTML='<p class="cm-msg cm-error">No se pudo conectar con Supabase.</p>';return;}
  const auth=page.querySelector("#cm-auth");
  if(user){
   auth.innerHTML='<div class="cm-msg">Sesión activa: '+esc(user.email||"conductor")+' <button id="cm-out" class="cm-btn cm-secondary">Cerrar sesión</button></div>';
   auth.querySelector("#cm-out").onclick=async()=>{await db.auth.signOut();user=null;render();};
   mainView();
  }else{
   auth.innerHTML='<div class="cm-panel"><h2>Conecta tu cuenta</h2><p class="cm-muted">Ingresa tu correo y te enviaremos un enlace seguro para acceder.</p><form id="cm-login"><input class="cm-field" name="email" type="email" required placeholder="Tu correo electrónico"><button class="cm-btn">ENVIAR ENLACE</button></form></div>';
   auth.querySelector("#cm-login").onsubmit=async e=>{e.preventDefault();const email=new FormData(e.currentTarget).get("email");const b=e.currentTarget.querySelector("button");b.disabled=true;const r=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});b.disabled=false;notice(r.error?r.error.message:"Revisa tu correo y abre el enlace de acceso.");};
   page.querySelector("#cm-main").innerHTML='<p class="cm-muted">Inicia sesión para crear grupos, solicitar unirte y compartir invitaciones.</p>';
  }
 }
 function mainView(){
  page.querySelector("#cm-main").innerHTML=
   '<div class="cm-panel"><h2>Crear grupo de ruta</h2><form id="cm-create">'+
   '<label class="cm-label">Nombre del grupo</label><input class="cm-field" name="name" maxlength="70" required placeholder="Ej. Ruta al norte">'+
   '<label class="cm-label">Descripción</label><textarea class="cm-field" name="description" maxlength="500" rows="3" placeholder="Describe la salida"></textarea>'+
   '<div class="cm-row"><input class="cm-field" name="origin" placeholder="Origen"><input class="cm-field" name="destination" placeholder="Destino"></div>'+
   '<label class="cm-label">Fecha de salida (opcional)</label><input class="cm-field" name="departure_at" type="datetime-local">'+
   '<label class="cm-label"><input type="checkbox" name="is_private"> Grupo privado</label><button class="cm-btn">＋ CREAR GRUPO</button></form></div>'+
   '<div class="cm-panel"><h2>Unirme con código</h2><form id="cm-code" class="cm-row"><input class="cm-field" name="code" required placeholder="Código de invitación"><button class="cm-btn">UNIRME</button></form></div>'+
   '<div class="cm-panel"><h2>Grupos de ruta</h2><div id="cm-groups">Cargando...</div></div>';
  page.querySelector("#cm-create").onsubmit=createGroup;
  page.querySelector("#cm-code").onsubmit=joinCode;
  loadGroups();
 }
 async function createGroup(e){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const p={name:String(f.get("name")).trim(),description:String(f.get("description")||""),origin:String(f.get("origin")||"")||null,destination:String(f.get("destination")||"")||null,departure_at:f.get("departure_at")?new Date(f.get("departure_at")).toISOString():null,is_private:f.has("is_private"),created_by:user.id};
  const b=e.currentTarget.querySelector("button");b.disabled=true;
  const r=await db.from("ruta360_groups").insert(p);b.disabled=false;
  if(r.error){notice(r.error.message);return;}e.currentTarget.reset();notice("Grupo creado correctamente.");loadGroups();
 }
 async function loadGroups(){
  const host=page.querySelector("#cm-groups");if(!host)return;
  const r=await db.from("ruta360_groups").select("id,name,description,origin,destination,departure_at,is_private,invite_code,created_by").order("created_at",{ascending:false}).limit(50);
  if(r.error){host.innerHTML='<p class="cm-error">No se pudieron cargar los grupos. Ejecuta primero supabase/community.sql en Supabase.</p>';return;}
  if(!r.data.length){host.innerHTML='<p class="cm-muted">Aún no hay grupos. ¡Crea el primero!</p>';return;}
  const ids=r.data.map(g=>g.id), mr=await db.from("ruta360_group_members").select("group_id,user_id,status,role").in("group_id",ids), members=mr.data||[];
  host.innerHTML=r.data.map(g=>{
   const mine=members.find(m=>m.group_id===g.id&&m.user_id===user.id),count=members.filter(m=>m.group_id===g.id&&m.status==="active").length;
   const route=[g.origin,g.destination].filter(Boolean).join(" → "),date=g.departure_at?new Date(g.departure_at).toLocaleString("es-CL"):"Fecha por definir";
   let action=mine?(mine.role==="owner"?"<span class=cm-chip>ADMINISTRADOR</span>":mine.status==="pending"?"<span class=cm-chip>SOLICITUD PENDIENTE</span>":"<span class=cm-chip>INTEGRANTE</span>"):'<button class="cm-btn cm-secondary" data-join="'+esc(g.id)+'">SOLICITAR UNIRME</button>';
   let owner=mine&&mine.role==="owner"?'<button class="cm-btn cm-secondary" data-share="'+esc(g.id)+'">COPIAR INVITACIÓN</button><button class="cm-btn cm-secondary" data-requests="'+esc(g.id)+'">VER SOLICITUDES</button><div id="cm-requests-'+esc(g.id)+'"></div>':"";
   return '<article class="cm-card"><h3>'+esc(g.name)+'</h3><p class="cm-muted">'+esc(g.description||"Sin descripción")+'</p>'+(route?'<span class="cm-chip">📍 '+esc(route)+'</span>':"")+'<span class="cm-chip">👥 '+count+' integrantes</span><span class="cm-chip">🗓 '+esc(date)+'</span><span class="cm-chip">'+(g.is_private?"🔒 PRIVADO":"🌐 PÚBLICO")+'</span>'+action+owner+'</article>';
  }).join("");
  host.querySelectorAll("[data-join]").forEach(b=>b.onclick=async()=>{const x=await db.from("ruta360_group_members").insert({group_id:b.dataset.join,user_id:user.id,role:"member"});if(x.error&&x.error.code!=="23505")notice(x.error.message);else notice("Solicitud enviada o incorporación realizada.");loadGroups();});
  host.querySelectorAll("[data-share]").forEach(b=>b.onclick=async()=>{const g=r.data.find(x=>x.id===b.dataset.share),u=new URL(location.href);u.searchParams.set("grupo",g.invite_code);const msg="Te invito al grupo "+g.name+" de EN RUTA: "+u.toString();try{if(navigator.share)await navigator.share({title:"Invitación EN RUTA",text:msg,url:u.toString()});else{await navigator.clipboard.writeText(msg);notice("Invitación copiada.");}}catch(err){if(err.name!=="AbortError")notice("No se pudo compartir. Código: "+g.invite_code);}});
  host.querySelectorAll("[data-requests]").forEach(b=>b.onclick=()=>loadRequests(b.dataset.requests));
 }
 async function joinCode(e){e.preventDefault();const code=String(new FormData(e.currentTarget).get("code")).trim().toUpperCase();const r=await db.rpc("ruta360_join_group_by_code",{p_code:code});if(r.error)notice(r.error.message);else notice(r.data.status==="pending"?"Solicitud enviada al administrador.":"¡Te uniste al grupo!");e.currentTarget.reset();loadGroups();}
 async function loadRequests(id){
  const host=page.querySelector("#cm-requests-"+CSS.escape(id));const r=await db.from("ruta360_group_members").select("id,user_id").eq("group_id",id).eq("status","pending");
  if(r.error){notice(r.error.message);return;}if(!r.data.length){host.innerHTML='<p class="cm-muted">No hay solicitudes pendientes.</p>';return;}
  host.innerHTML=r.data.map(m=>'<div class="cm-card">Conductor '+esc(m.user_id.slice(0,8))+'… <button class="cm-btn" data-approve="'+esc(m.id)+'">ACEPTAR</button></div>').join("");
  host.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{const x=await db.from("ruta360_group_members").update({status:"active"}).eq("id",b.dataset.approve);if(x.error)notice(x.error.message);else{notice("Participante aceptado.");loadRequests(id);loadGroups();}});
 }
 window.addEventListener("enruta:navigate",e=>{const s=e.detail&&e.detail.section;if(s==="grupos"||s==="comunidad"){show(true);render();}else if(s==="inicio")show(false);});
 window.addEventListener("enruta:ready",()=>{if(app.state.currentSection==="grupos"||app.state.currentSection==="comunidad"){show(true);render();}});
 const invite=new URLSearchParams(location.search).get("grupo");
 if(invite){const old=app.navigate;app.navigate=function(s){old(s);if(s==="grupos")setTimeout(()=>{const i=page.querySelector('[name="code"]');if(i)i.value=invite;},500);};}
}
if(window.ENRUTA)start();else window.addEventListener("enruta:ready",start,{once:true});
})();