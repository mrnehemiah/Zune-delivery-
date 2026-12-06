import { assertActiveDriverAccount } from "./auth-shared.js";
import { getZuneDriverQueue } from "./zune-api-client.js";
import{createClient}from'https://esm.sh/@supabase/supabase-js@2.119.0';
const db=createClient('https://rpkogiieegqgxqbzwxwo.supabase.co','sb_publishable_2TEqZv-NBM9n5knU46ngqA_wqO3V1uf',{auth:{storageKey:'zune-delivery-driver-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={pending:'Inasubiri idhini',active:'Akaunti hai',rejected:'Maombi yamekataliwa',suspended:'Akaunti imesimamishwa'};
const jobLabels={pending:'Inasubiri dereva',assigned:'Dereva amechaguliwa',ready_for_pickup:'Subiri kukabidhiwa',picked_up:'Mzigo umepokelewa',in_transit:'Safari inaendelea',delivered:'Umefikisha · subiri mnunuzi',completed:'Imekamilika',cancelled:'Imeghairiwa'};
const required=['national_id','driver_photo','driving_license','vehicle_registration','vehicle_insurance'];
const statIcons={account:'<path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',orders:'<path d="M4 7h16v13H4zM8 7V4h8v3M8 12h8m-8 4h5"/>',done:'<path d="m4 12 5 5L20 6"/><circle cx="12" cy="12" r="9"/>',docs:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7m-7 4h7"/>'};
function notice(t,error=false){const n=$('#notice');n.textContent=t;n.classList.remove('hidden','error');if(error)n.classList.add('error')}
function tr(sw,en){return lang==='sw'?sw:en}
function stat(label,value,type){return '<article class="stat"><span class="stat-icon-3d"><svg viewBox="0 0 24 24">'+statIcons[type]+'</svg></span><span>'+label+'</span><strong>'+value+'</strong></article>'}
let lang='sw';
async function init(){
 const{data:{session},error:ae}=await db.auth.getSession();if(ae)throw ae;if(!session){location.replace('./login.html');return}
 const user=session.user;
 const profile=await assertActiveDriverAccount(user);
 if(profile?.role==='admin'){
  const {error:auditError}=await db.rpc('zune_record_system_access',{p_system_key:'delivery',p_access_mode:'admin_view'});if(auditError)throw auditError;
  const {data:overview,error:overviewError}=await db.rpc('zune_admin_delivery_workspace_overview');if(overviewError)throw overviewError;
  const m=overview||{},n=v=>new Intl.NumberFormat('en-TZ').format(Number(v)||0);
  document.querySelector('.dashboard-frame').innerHTML='<main style="width:min(1100px,100%);margin:0 auto;padding:clamp(20px,5vw,48px);color:#f3f7fb"><p style="letter-spacing:2px;color:#80d8ed;font-size:11px;font-weight:900">ZUNE DELIVERY · ADMIN VIEW</p><h1 style="font-size:clamp(28px,5vw,42px);margin:12px 0">Delivery Workspace Overview</h1><p style="color:#aebdce;line-height:1.8">Unaangalia mfumo wa Delivery kama Admin. Hujabadilishwa kuwa Driver; huna dereva profile, kazi binafsi au mapato ya dereva.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin:28px 0">'+[['Madereva wote',m.drivers_total],['Madereva hai',m.drivers_active],['Maombi pending',m.applications_pending],['Nyaraka pending',m.documents_pending],['Delivery zinazoendelea',m.deliveries_active],['Delivery zilizokamilika',m.deliveries_completed]].map(([label,value])=>'<article style="padding:20px;border:1px solid #ffffff20;border-radius:18px;background:#ffffff0a"><small style="color:#aebdce">'+label+'</small><strong style="display:block;font-size:30px;margin-top:10px">'+n(value)+'</strong></article>').join('')+'</div><section style="padding:22px;border:1px solid #ffffff20;border-radius:18px;background:#ffffff08"><h2>Admin View · Read-only</h2><p style="color:#aebdce;line-height:1.8">Muhtasari huu ni wa ukaguzi. Kwa kuidhinisha madereva, kukagua nyaraka, kusimamia malipo na kazi, tumia ZUNE Admin Control Center.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><a href="https://mrnehemiah.github.io/admin/" style="padding:13px 18px;border-radius:12px;background:#d7b66d;color:#14251d;font-weight:800;text-decoration:none">Fungua Admin Control Center ↗</a><a href="https://mrnehemiah.github.io/zuneacts/" style="padding:13px 18px;border-radius:12px;border:1px solid #ffffff35;color:#fff;text-decoration:none">Seller Workspace ↗</a></div></section></main>';
  return;
 }
 const [{data:driver,error:de},{data:app,error:ape},{data:docs,error:dce},{data:jobs,error:je}]=await Promise.all([
 db.from('delivery_driver_profiles').select('user_id,full_name,phone_number,vehicle_type,vehicle_registration,license_number,status,rejection_reason,profile_photo_path').eq('user_id',user.id).maybeSingle(),
 db.from('delivery_driver_applications').select('status,review_note').eq('user_id',user.id).order('submitted_at',{ascending:false}).limit(1).maybeSingle(),
 db.from('delivery_driver_documents').select('document_type,status,expiry_date,review_note').eq('user_id',user.id),
 getZuneDriverQueue(db).then(data=>({data,error:null}),error=>({data:null,error}))]);
 if(de)throw de;if(ape)throw ape;if(dce)throw dce;if(je)console.warn('Driver queue eligibility:',je.message);const queueError=je?.message||null;
 if(!driver){notice(tr('Wasifu wa dereva haujapatikana.','Driver profile was not found.'),true);return}
 const status=driver.status||app?.status||'pending',name=driver.full_name||user.email;
 $('#greeting').innerHTML='<span class="driver-greeting-avatar" id="driverGreetingAvatar" aria-hidden="true"></span>'+esc(tr('Habari, ','Hello, ')+name.split(' ')[0]+'!');if(driver.profile_photo_path){const{data:photo}=await db.storage.from('zune-driver-documents').createSignedUrl(driver.profile_photo_path,3600);if(photo?.signedUrl)$('#driverGreetingAvatar').innerHTML='<img alt="" src="'+esc(photo.signedUrl)+'">';}
 $('#statusText').innerHTML='<span class="status '+(status==='active'?'':status==='pending'?'pending':'bad')+'">'+esc(labels[status]||status)+'</span><span class="hero-status-copy">'+(status==='active'?tr(' Akaunti yako iko active; kupokea oda kunahitaji nyaraka na taarifa za chombo zilizo kamili.',' Your account is active; delivery eligibility requires complete documents and vehicle details.'):tr(' Kamilisha hatua za uhakiki ili uweze kupokea oda.',' Complete verification to become eligible for delivery assignments.'))+'</span>';
 const jobsWithOrderNumbers=await Promise.all((jobs||[]).map(async j=>{const{data:orderNumber,error:orderNumberError}=await db.rpc('zune_delivery_driver_order_numbers',{p_delivery_id:j.delivery_id});if(orderNumberError)console.warn('Delivery Order ID:',orderNumberError.message);return {...j,order_number:orderNumber||null};}));
 const active=jobsWithOrderNumbers.filter(j=>!['completed','cancelled'].includes(j.delivery_status));
 const completed=(jobs||[]).filter(j=>j.delivery_status==='completed').length;
 const today=new Date().toISOString().slice(0,10);
 const requiredForDriver=required.filter(t=>!(t==='driving_license'&&driver.vehicle_type==='bicycle'));
 const isCurrentApproved=d=>d.status==='approved'&&(['driving_license','vehicle_insurance'].includes(d.document_type)?!!d.expiry_date&&d.expiry_date>=today:(!d.expiry_date||d.expiry_date>=today));
 const approved=requiredForDriver.filter(t=>(docs||[]).some(d=>d.document_type===t&&isCurrentApproved(d))).length;
 const missing=requiredForDriver.filter(t=>!(docs||[]).some(d=>d.document_type===t&&isCurrentApproved(d)));
 const vehicleIncomplete=status==='active'&&driver.vehicle_type!=='bicycle'&&(!driver.vehicle_registration||!driver.license_number);
 $('#stats').innerHTML=stat(tr('Hali ya akaunti','Account status'),esc(labels[status]||status),'account')+stat(tr('Oda zinazoendelea','Active deliveries'),active.length,'orders')+stat(tr('Oda zilizokamilika','Completed deliveries'),completed,'done')+stat(tr('Nyaraka zilizoidhinishwa','Approved documents'),approved+'/'+requiredForDriver.length,'docs');
 if(status!=='active')notice(status==='rejected'?tr('Maombi yamekataliwa: ','Application rejected: ')+(app?.review_note||driver.rejection_reason||''):tr('Maombi yako yanasubiri idhini ya Admin. Huwezi kupokea oda bado.','Your application is awaiting Admin approval. You cannot receive deliveries yet.'),status==='rejected');
 else if(vehicleIncomplete)notice(tr('Taarifa za usajili wa chombo au leseni hazijawekwa. Fungua Akaunti, tuma ombi la mabadiliko, kisha subiri Admin athibitishe.','Vehicle registration or license details are missing. Open Account, submit a change request, and wait for Admin approval.'));
 else if(missing.length)notice(tr('Kabla ya kupangiwa oda, idhinisha nyaraka hizi: ','Before receiving deliveries, get these documents approved: ')+missing.join(', '));
 else if(queueError)notice(tr('Huwezi kuona foleni ya oda kwa sasa: ','The delivery queue is unavailable: ')+queueError,true);
 else notice(tr('Akaunti na nyaraka zako ziko tayari. Oda mpya zitaonekana hapa zikikupangiwa.','Your account and documents are approved. New assignments will appear here.'));
 $('#documentStatus').textContent=vehicleIncomplete?tr('Taarifa za chombo hazijakamilika. Tuma ombi kwenye sehemu ya Akaunti.','Vehicle details are incomplete. Submit a request from Account.'):missing.length?tr('Bado hazijaidhinishwa: ','Still awaiting approval: ')+missing.join(', '):tr('Nyaraka zote za lazima zimeidhinishwa.','All required documents are approved.');
 $('#docsList').innerHTML=requiredForDriver.map(t=>{const d=(docs||[]).find(x=>x.document_type===t);return '<div class="doc-row"><span>'+({national_id:'Kitambulisho cha Taifa',driver_photo:'Picha ya dereva',driving_license:'Leseni/ruhusa',vehicle_registration:'Kadi ya usajili',vehicle_insurance:'Bima ya chombo'}[t])+'</span><b>'+(!d?'Haijapakiwa':d.status==='approved'?'Imeidhinishwa':d.status==='rejected'?'Rudisha tena':'Inasubiri')+'</b></div>'}).join('');
 const queue=$('#queue');if(!active.length){queue.innerHTML='<p class="muted">'+tr('Kwa sasa hakuna oda inayoendelea uliopangiwa.','You have no active delivery assignments right now.')+'</p>'}
 else queue.innerHTML=active.slice(0,5).map(j=>'<article class="job"><div class="job-top"><b>Oda #'+esc(j.order_number||j.delivery_id.slice(0,8).toUpperCase())+'</b><span class="status">'+esc(jobLabels[j.delivery_status]||j.delivery_status)+'</span></div><p><b>'+tr('Mpokeaji:','Recipient:')+'</b> '+esc(j.recipient_name||'—')+' · '+esc(j.recipient_phone||'—')+'<br><b>'+tr('Anwani:','Address:')+'</b> '+esc([j.delivery_address,j.region,j.district].filter(Boolean).join(', ')||'—')+'</p><div class="actions"><a class="btn soft" href="./jobs.html">'+tr('Fungua oda','Open delivery')+'</a>'+(j.latitude!=null&&j.longitude!=null?'<a class="btn soft" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat='+j.latitude+'&mlon='+j.longitude+'#map=16/'+j.latitude+'/'+j.longitude+'">'+tr('Ramani','Map')+'</a>':'')+'</div></article>').join('');
}
$('#logoutBtn').addEventListener('click',async()=>{const{error}=await db.auth.signOut();if(error){notice(error.message,true);return}location.replace('./login.html')});
$('#languageBtn').addEventListener('click',()=>{lang=lang==='sw'?'en':'sw';$('#languageBtn').textContent=lang==='sw'?'EN':'SW';init().catch(e=>notice(e.message,true))});
db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT')location.replace('./login.html')});
init().catch(e=>notice(e.message||'Imeshindikana kupakia dashibodi.',true));