/* EN RUTA - PERFIL SOS Y SALUD */
(() => {
"use strict";
if(window.__ENRUTA_PROFILE__)return;
window.__ENRUTA_PROFILE__=true;
function init(){
 const app=window.ENRUTA, main=document.querySelector("#inicio");
 if(!app||!main)return;
 let page=document.getElementById("profile-sos-page"),db=null,user=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const css=document.createElement("style");
 css.textContent="#profile-sos-page{max-width:650px;margin:auto;padding:18px 18px 110px}#profile-sos-page .ps-hero,#profile-sos-page .ps-panel{padding:18px;margin:14px 0;border:1px solid rgba(0,217,255,.25);border-radius:18px;background:linear-gradient(145deg,#102a4a,#07111f)}#profile-sos-page .ps-kicker{color:#00d9ff;font-size:11px;letter-spacing:3px}#profile-sos-page h1{font-size:28px;margin:10px 0}#profile-sos-page h2{font-size:16px;margin:4px 0 12px}#profile-sos-page p,#profile-sos-page .ps-muted{color:#91a7c2;line-height:1.5;font-size:13px}#profile-sos-page .ps-field{display:block;width:100%;padding:12px;margin:7px 0 13px;border:1px solid rgba(0,217,255,.3);border-radius:10px;background:#07111f;color:white;font:inherit}#profile-sos-page label{font-size:12px;color:#a9bfd6}#profile-sos-page .ps-btn{width:100%;padding:14px;margin:8px 0;border:1px solid #00d9ff;border-radius:11px;background:linear-gradient(100deg,#087bff,#00aeca);color:white;font-weight:bold}#profile-sos-page .ps-msg{padding:11px;border-radius:10px;background:#10243b;color:#9edfff;font-size:12px;margin:10px 0}#profile-sos-page .ps-warning{border-color:#ff6676;background:#29121d;color:#ffc1c9}#profile-sos-page .ps-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}#profile-sos-page .ps-grid>div{min-width:0}@media(max-width:420px){#profile-sos-page .ps-grid{grid-template-columns:1fr}}";
 document.head.appendChild(css);
 if(!page){page=document.createElement("section");page.id="profile-sos-page";page.hidden=true;main.appendChild(page);}
 const keys=["full_name","birth_date","blood_type","allergies","conditions","medications","disabilities","emergency_contact_name","emergency_contact_phone","emergency_contact_relation","additional_info"];
 const label={
 full_name:"Nombre completo",birth_date:"Fecha de nacimiento (opcional)",blood_type:"Grupo sanguíneo",allergies:"Alergias",conditions:"Enfermedades o condiciones de salud",medications:"Medicamentos que utilizas",disabilities:"Discapacidades o necesidades de asistencia",emergency_contact_name:"Nombre del contacto de emergencia",emergency_contact_phone:"Teléfono de emergencia",emergency_contact_relation:"Relación contigo",additional_info:"Otra información importante"
 };
 const fields={};
 const setNotice=(s,err=false)=>{const n=page.querySelector("#ps-notice");if(n){n.textContent=s;n.style.color=err?"#ff9eaa":"#9edfff";n.hidden=false;}};
 async function connect(){db=await window.ENRUTA_SUPABASE_READY;const r=await db.auth.getUser();user=r.data.user||null;}
 async function loadProfile(){
  const r=await db.from("ruta360_emergency_profiles").select(keys.join(",")).eq("user_id",user.id).maybeSingle();
  if(r.error)throw r.error;
  return r.data||{};
 }
 function formHtml(data){
  const blood=["No lo sé","O+","O-","A+","A-","B+","B-","AB+","AB-"];
  return '<div class="ps-hero"><div class="ps-kicker">RUTA 360 / PROTECCIÓN PERSONAL</div><h1>🛡️ Mi perfil SOS</h1><p>Registra tus datos personales y de salud para que estén disponibles cuando necesites asistencia.</p></div>'+
  '<div class="ps-msg ps-warning">🔒 PRIVACIDAD: esta información es privada y solo tu cuenta puede consultarla o modificarla. No se publica en Comunidad.</div>'+
  '<form id="ps-form"><div class="ps-panel"><h2>Datos personales</h2>'+field("full_name",data.full_name,"text","Ej. Nombre y apellidos")+'<label>Fecha de nacimiento (opcional)</label><input class="ps-field" name="birth_date" type="date" value="'+esc(data.birth_date||"")+'"></div>'+
  '<div class="ps-panel"><h2>❤️ Información de salud</h2><label>Grupo sanguíneo</label><select class="ps-field" name="blood_type">'+blood.map(v=>'<option value="'+esc(v)+'" '+(data.blood_type===v?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select>'+
  field("allergies",data.allergies,"textarea","Medicamentos, alimentos, picaduras, otras…")+
  field("conditions",data.conditions,"textarea","Ej. diabetes, epilepsia, hipertensión, problemas cardíacos…")+
  field("medications",data.medications,"textarea","Nombre y dosis, si corresponde")+
  field("disabilities",data.disabilities,"textarea","Movilidad reducida, audición, visión u otras necesidades")+
  field("additional_info",data.additional_info,"textarea","Información que el personal de asistencia debería conocer")+'</div>'+
  '<div class="ps-panel"><h2>📞 Contacto de emergencia</h2>'+field("emergency_contact_name",data.emergency_contact_name,"text","Nombre de la persona")+
  field("emergency_contact_phone",data.emergency_contact_phone,"tel","+56 9 1234 5678")+
  field("emergency_contact_relation",data.emergency_contact_relation,"text","Ej. pareja, familiar, amigo")+'</div>'+
  '<button class="ps-btn" type="submit">GUARDAR MI PERFIL SOS</button></form><div id="ps-notice" class="ps-msg" hidden></div>'+
  '<p class="ps-muted">Mantén estos datos actualizados. En una emergencia real, entrega también esta información directamente al personal de salud. EN RUTA no reemplaza la atención médica.</p>'+
  '<p class="ps-muted" style="text-align:center;font-size:10px">RUTA 360 © 2026 · TECNOLOGÍA PARA CADA KILÓMETRO</p>';
 }
 function field(k,v,type,placeholder){
  const isArea=type==="textarea";
  return '<label>'+label[k]+'</label>'+(isArea?'<textarea class="ps-field" name="'+k+'" rows="3" maxlength="2000" placeholder="'+esc(placeholder)+'">'+esc(v||"")+'</textarea>':'<input class="ps-field" name="'+k+'" type="'+type+'" maxlength="180" value="'+esc(v||"")+'" placeholder="'+esc(placeholder)+'">');
 }
 async function render(){
  page.innerHTML='<div class="ps-hero"><div class="ps-kicker">RUTA 360 / PROTECCIÓN PERSONAL</div><h1>🛡️ Mi perfil SOS</h1><p>Cargando tu perfil...</p></div>';
  try{await connect();}catch(e){page.innerHTML='<p class="ps-msg ps-warning">No se pudo conectar con Supabase.</p>';return;}
  if(!user){page.innerHTML='<div class="ps-hero"><h1>🛡️ Mi perfil SOS</h1><p>Debes iniciar sesión para guardar tu información personal y de salud de forma privada.</p></div><div class="ps-panel"><p>Inicia sesión desde Comunidad con tu correo y vuelve a esta sección.</p></div>';return;}
  try{
   const data=await loadProfile();page.innerHTML=formHtml(data);
   page.querySelector("#ps-form").addEventListener("submit",save);
  }catch(e){console.error(e);page.innerHTML='<p class="ps-msg ps-warning">No se pudo cargar el perfil. Comprueba que ejecutaste supabase/profile-sos.sql en Supabase. Detalle: '+esc(e.message)+'</p>';}
 }
 async function save(e){
  e.preventDefault();const form=e.currentTarget,fd=new FormData(form),payload={user_id:user.id};
  keys.forEach(k=>{payload[k]=String(fd.get(k)||"").trim()||null;});
  const b=form.querySelector("button");b.disabled=true;
  const r=await db.from("ruta360_emergency_profiles").upsert(payload,{onConflict:"user_id"});
  b.disabled=false;
  if(r.error){setNotice("No se pudo guardar: "+r.error.message,true);return;}
  const profile={
   fullName:payload.full_name||"",bloodType:payload.blood_type||"",allergies:payload.allergies||"",
   diseases:payload.conditions||"",medications:payload.medications||"",
   emergencyContact:payload.emergency_contact_name||"",emergencyPhone:payload.emergency_contact_phone||"",
   additionalInfo:[payload.disabilities,payload.additional_info].filter(Boolean).join(" · ")
  };
  Object.assign(app.emergencyProfile||{},profile);
  app.state.profile=profile;
  window.dispatchEvent(new CustomEvent("enruta:emergency-profile-updated",{detail:profile}));
  setNotice("Perfil SOS guardado de forma privada en tu cuenta.");
 }
 function show(on){page.hidden=!on;const home=main.querySelector(":scope > .container");if(home)home.style.display=on?"none":"";}
 window.addEventListener("enruta:navigate",e=>{if(e.detail?.section==="perfil"){show(true);render();}else if(e.detail?.section==="inicio")show(false);});
 window.addEventListener("enruta:ready",()=>{if(app.state.currentSection==="perfil"){show(true);render();}});
 const profileButton=document.getElementById("profileButton");
 if(profileButton)profileButton.addEventListener("click",()=>app.navigate("perfil"));
}
if(window.ENRUTA)init();else window.addEventListener("enruta:ready",init,{once:true});
})();