"use strict";
const CATS=["Wudu","Toilet","Taman","Kantin","Lainnya"],KEY="aquacount.v1";
const TIPS={Wudu:"Pasang pembatas bukaan keran dan biasakan menutup keran saat menggosok.",Toilet:"Periksa kebocoran kloset dan keran; pertimbangkan flush dual-mode.",Taman:"Siram pagi/sore memakai air tampungan hasil pengukuran atau air wudu.",Kantin:"Cuci bertahap di bak, bukan dengan keran mengalir terus.",Lainnya:"Cek kebocoran dan batasi bukaan keran."};
const SAMPLE=()=>[
{id:1,nama:"Keran wudu (contoh)",kategori:"Wudu",debit:6,durasi:1.5,frekuensi:2,pengguna:200,contoh:true},
{id:2,nama:"Toilet siswa (contoh)",kategori:"Toilet",debit:8,durasi:0.7,frekuensi:2,pengguna:150,contoh:true},
{id:3,nama:"Keran taman (contoh)",kategori:"Taman",debit:15,durasi:10,frekuensi:1,pengguna:3,contoh:true},
{id:4,nama:"Cuci kantin (contoh)",kategori:"Kantin",debit:5,durasi:2,frekuensi:4,pengguna:40,contoh:true}];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const num=v=>{v=Number(v);return Number.isFinite(v)&&v>0?v:0};
const fmt=(v,d=1)=>(Number.isFinite(v)?v:0).toLocaleString("id-ID",{maximumFractionDigits:d});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let S={data:SAMPLE(),tarif:0,c:0},editId=null;
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&Array.isArray(r.data))S={data:r.data,tarif:num(r.tarif),c:num(r.c)}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}

/* ---- Rumus LKPD ---- */
function vol(f,o={}){ // V = Q × t × f × n (dengan simulasi opsional pada salinan nilai, bukan data asli)
  const on=!o.cat||o.cat==="all"||f.kategori===o.cat;
  const q=num(f.debit)*(1-(on?o.debitPct||0:0)/100),t=Math.max(0,num(f.durasi)-(on?o.durasiMin||0:0));
  return q*t*num(f.frekuensi)*num(f.pengguna)}
function total(o){let s=0;for(const f of S.data)s+=vol(f,o);return s}
const bulan=v=>v*22/1000;
function status(v,T,n){if(n<2||T<=0)return"Aman";const r=v/T*n;if(r>=1.5)return"Boros";if(r>=1.1)return"Waspada";return"Aman"}
const pill=s=>`<span class="pill ${s.toLowerCase()}">${s}</span>`;
function topOf(){let t=null;for(const f of S.data){const v=vol(f);if(!t||v>t.v)t={f,v}}return t}

/* ---- Grafik SVG ---- */
const COL=["#5E7F67","#3F8DB5","#9DB5A0","#A9D3E6"];
function legend(names){return`<div class="lg">${names.map((n,i)=>`<span><i style="background:${COL[i]}"></i>${esc(n)}</span>`).join("")}</div>`}
function grid(W,H,p,max,fmtY){let s="";for(let i=0;i<=4;i++){const y=H-p.b-(H-p.t-p.b)*i/4;s+=`<line x1="${p.l}" x2="${W-p.r}" y1="${y}" y2="${y}" stroke="#DCE6DE"/><text x="${p.l-6}" y="${y+4}" text-anchor="end">${fmtY(max*i/4)}</text>`}return s}
function bars(el,labels,ser,names){
  if(!labels.length){el.innerHTML='<p class="empty">Belum ada data untuk digambar.</p>';return}
  const W=640,H=260,p={l:56,b:44,t:12,r:8},max=Math.max(1,...ser.flat()),g=(W-p.l-p.r)/labels.length,bw=Math.min(46,g*.7/ser.length);
  const an=el.querySelector("svg")?"":"bar";let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik batang">`+grid(W,H,p,max,v=>fmt(v,0));
  labels.forEach((l,i)=>{const cx=p.l+g*(i+.5);ser.forEach((a,k)=>{const h=(H-p.t-p.b)*a[i]/max,x=cx-bw*ser.length/2+k*bw;
    s+=`<rect class="${an}" style="animation-delay:${i*70+k*40}ms" x="${x}" y="${H-p.b-h}" width="${bw-2}" height="${Math.max(h,0)}" rx="4" fill="${COL[k]}"><title>${esc(l)}: ${fmt(a[i])} L</title></rect>`});
    s+=`<text x="${cx}" y="${H-p.b+16}" text-anchor="middle">${esc(l.length>13?l.slice(0,12)+"…":l)}</text>`});
  el.innerHTML=s+"</svg>"+legend(names)}
function lines(el,ser,names){
  const W=640,H=260,p={l:60,b:30,t:12,r:10},X=22,max=Math.max(1,...ser.flat()),sx=x=>p.l+(W-p.l-p.r)*x/X,sy=y=>H-p.b-(H-p.t-p.b)*y/max;
  const an=el.querySelector("svg")?"":"ln";let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik akumulasi">`+grid(W,H,p,max,v=>fmt(v/1000,1)+"k");
  [0,5,10,15,22].forEach(x=>s+=`<text x="${sx(x)}" y="${H-10}" text-anchor="middle">hari ${x}</text>`);
  ser.forEach((a,k)=>s+=`<path class="${an}" pathLength="1" d="${a.map((y,x)=>(x?"L":"M")+sx(x)+","+sy(y)).join("")}" fill="none" stroke="${COL[k]}" stroke-width="3" stroke-linecap="round"/>`);
  el.innerHTML=s+"</svg>"+legend(names)}

/* ---- Render tiap halaman ---- */
const prev={};
function countUp(){const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;$$("[data-n]").forEach(el=>{const to=+el.dataset.n,d=+el.dataset.d,from=prev[d]||0,t0=performance.now();prev[d]=to;if(rm||from===to)return;
  (function tick(t){const p=Math.min(1,(t-t0)/900),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e,d);if(p<1)requestAnimationFrame(tick)})(t0)})}
function renderDash(){
  const T=total(),B=bulan(T),n=S.data.length,t=topOf(),st=t?status(t.v,T,n):"-";
  $("#hero").innerHTML=`<div><small>Total konsumsi harian</small><div class="big"><span data-n="${T}" data-d="0">${fmt(T,0)}</span> <small>L/hari</small></div></div><div><small>Estimasi bulanan (22 hari efektif)</small><div class="big"><span data-n="${B}" data-d="2">${fmt(B,2)}</span> <small>m³/bulan</small></div></div>`;
  $("#stats").innerHTML=[["Fasilitas terdata",n+" titik"],["Terboros",t&&T>0?esc(t.f.nama)+" ("+fmt(t.v/T*100,0)+"%)":"–"],["Status penggunaan",n?pill(st)+" "+(t?"<small>"+esc(t.f.kategori)+"</small>":""):"–"],["Estimasi biaya",S.tarif>0?"Rp "+fmt(B*S.tarif,0)+"/bulan":"Isi tarif di Analisis"]].map(([a,b])=>`<div class="stat"><small>${a}</small><b>${b}</b></div>`).join("");
  bars($("#chDash"),S.data.map(f=>f.nama),[S.data.map(f=>vol(f))],["Konsumsi (L/hari)"]);countUp()}
function renderTable(){
  const q=$("#q").value.trim().toLowerCase(),fl=$("#fil").value,T=total();
  const rows=S.data.filter(f=>(fl==="all"||f.kategori===fl)&&f.nama.toLowerCase().includes(q));
  $("#tbody").innerHTML=rows.length?rows.map(f=>`<tr><td data-label="Fasilitas">${esc(f.nama)} ${f.contoh?'<span class="tag">Contoh</span>':""}</td><td data-label="Kategori">${esc(f.kategori)}</td><td class="n" data-label="Debit Q (L/menit)">${fmt(f.debit,2)}</td><td class="n" data-label="Durasi t (menit)">${fmt(f.durasi,2)}</td><td class="n" data-label="Frekuensi f (kali/hari)">${fmt(f.frekuensi,2)}</td><td class="n" data-label="Pengguna n (orang/hari)">${fmt(f.pengguna,0)}</td><td class="n" data-label="V (L/hari)"><b>${fmt(vol(f),0)}</b></td><td class="act"><button data-edit="${f.id}">Edit</button> <button data-del="${f.id}">Hapus</button></td></tr>`).join(""):`<tr><td colspan="8" class="empty">Tidak ada data. Tambahkan fasilitas lewat formulir di atas.</td></tr>`}
function renderCalc(){
  const T=total(),B=bulan(T);
  $("#calc").innerHTML=(S.data.length?S.data.map(f=>`<div class="card"><h2>${esc(f.nama)} <span class="tag">${esc(f.kategori)}</span></h2><p class="step">V = ${fmt(f.debit,2)} × ${fmt(f.durasi,2)} × ${fmt(f.frekuensi,2)} × ${fmt(f.pengguna,0)} = <b>${fmt(vol(f),1)} L/hari</b></p></div>`).join(""):'<div class="card empty">Belum ada data fasilitas.</div>')+
  `<div class="card"><h2>Total sekolah</h2><p class="step">V_total = ${S.data.map(f=>fmt(vol(f),0)).join(" + ")||"0"} = <b>${fmt(T,1)} L/hari</b></p><p class="step">V_bulan = (${fmt(T,1)} × 22) / 1.000 = <b>${fmt(B,3)} m³/bulan</b></p></div>`}
function sims(){const c=$("#sCat").value,dp=num($("#sDebit").value),dm=num($("#sDur").value);return[
  {n:`Skenario 1: debit turun ${dp}%`,o:{debitPct:dp,cat:c}},{n:`Skenario 2: durasi turun ${dm} menit`,o:{durasiMin:dm,cat:c}},{n:"Skenario 3: kombinasi",o:{debitPct:dp,durasiMin:dm,cat:c}}]}
function renderSim(){
  $("#oD").textContent=$("#sDebit").value;$("#oM").textContent=$("#sDur").value;
  const T=total(),sc=sims();
  $("#sims").innerHTML=sc.map(s=>{const N=total(s.o),d=T-N,p=T>0?d/T*100:0;return`<div class="stat"><small>${s.n}</small><b>${fmt(p,1)}% hemat</b><p class="step">Awal ${fmt(T,0)} → baru ${fmt(N,0)} L/hari<br>Selisih ${fmt(d,0)} L/hari<br>Bulanan ${fmt(bulan(T),2)} → ${fmt(bulan(N),2)} m³ (hemat ${fmt(bulan(d),2)} m³)</p></div>`}).join("");
  bars($("#chSc"),["Awal","Skenario 1","Skenario 2","Skenario 3"],[[T,...sc.map(s=>total(s.o))]],["Total (L/hari)"]);
  bars($("#chSim"),S.data.map(f=>f.nama),[S.data.map(f=>vol(f)),S.data.map(f=>vol(f,sc[2].o))],["Awal","Kombinasi"])}
function rec(f,v,st,avgQ,avgT){
  const a=v-vol(f,{debitPct:25}),b=v-vol(f,{durasiMin:1});let x=`${st==="Aman"?"Pertahankan kebiasaan ini.":"Prioritaskan penghematan di titik ini."} Debit −25% menghemat ${fmt(a,0)} L/hari; durasi −1 menit menghemat ${fmt(b,0)} L/hari. `;
  if(num(f.debit)>avgQ*1.25)x+="Debit di atas rata-rata fasilitas lain: kecilkan bukaan. ";
  if(num(f.durasi)>avgT*1.25)x+="Durasi di atas rata-rata: batasi lama pemakaian. ";
  return x+TIPS[f.kategori]}
function renderAnalisis(){
  const T=total(),n=S.data.length,m=T,c=S.c,t=topOf();
  $("#lin").innerHTML=`<p class="step"><b>f(x) = ${fmt(m,1)}x + ${fmt(c,1)}</b> &nbsp; gradien m = ${fmt(m,1)} L/hari</p><p>${n&&T>0?`Setiap tambahan 1 hari efektif, akumulasi pemakaian naik ${fmt(m,0)} L. Setelah 22 hari: f(22) = ${fmt(m*22+c,0)} L (${fmt(bulan(m*22+c),2)} m³). Semakin besar gradien, semakin boros sekolah; fasilitas terbesar penyumbangnya: <b>${esc(t.f.nama)}</b>.`:"Belum ada data konsumsi untuk dianalisis."}</p>`;
  const xs=[...Array(23).keys()],sc=sims()[2].o;
  lines($("#chAcc"),[xs.map(x=>total()*x+c),xs.map(x=>total(sc)*x+c)],["Kondisi awal","Setelah simulasi kombinasi"]);
  const avgQ=n?S.data.reduce((s,f)=>s+num(f.debit),0)/n:0,avgT=n?S.data.reduce((s,f)=>s+num(f.durasi),0)/n:0;
  $("#recs").innerHTML=n?[...S.data].sort((a,b)=>vol(b)-vol(a)).map(f=>{const v=vol(f),st=status(v,T,n);return`<div class="rec"><b>${esc(f.nama)}</b> ${pill(st)} <span class="step">gradien ${fmt(v,0)} L/hari · ${fmt(T>0?v/T*100:0,0)}% total</span><br>${esc(rec(f,v,st,avgQ,avgT))}</div>`}).join(""):'<p class="empty">Tambahkan data fasilitas untuk melihat rekomendasi.</p>';
  $("#cost").innerHTML=S.tarif>0?`Estimasi tagihan: <b>Rp ${fmt(bulan(T)*S.tarif,0)}/bulan</b>. Dengan simulasi kombinasi: Rp ${fmt(bulan(total(sc))*S.tarif,0)}/bulan.`:"Masukkan tarif untuk melihat estimasi biaya."}
function render(){renderDash();renderTable();renderCalc();renderSim();renderAnalisis()}

/* ---- Navigasi ---- */
function go(v){$$(".view").forEach(e=>e.classList.toggle("on",e.id==="v-"+v));$$("#nav button").forEach(b=>b.classList.toggle("on",b.dataset.go===v));scrollTo(0,0)}
$("#nav").addEventListener("click",e=>{const b=e.target.closest("button");if(b)go(b.dataset.go)});

/* ---- CRUD & validasi ---- */
$("#fKat").innerHTML=CATS.map(c=>`<option>${c}</option>`).join("");
$("#fil").innerHTML='<option value="all">Semua kategori</option>'+CATS.map(c=>`<option>${c}</option>`).join("");
$("#sCat").innerHTML='<option value="all">Semua kategori</option>'+CATS.map(c=>`<option>${c}</option>`).join("");
function resetForm(){editId=null;$("#form").reset();$("#hVol").value=1;$("#hOut").textContent="";$("#err").textContent="";$("#formTitle").textContent="Tambah fasilitas";$("#saveBtn").textContent="Tambah data";$("#cancelBtn").hidden=true}
$("#form").addEventListener("submit",e=>{e.preventDefault();
  const nama=$("#fNama").value.trim(),v={debit:$("#fDebit").value,durasi:$("#fDur").value,frekuensi:$("#fFrek").value,pengguna:$("#fUser").value};
  if(!nama)return $("#err").textContent="Nama fasilitas wajib diisi.";
  for(const [k,l] of [["debit","Debit"],["durasi","Durasi"],["frekuensi","Frekuensi"],["pengguna","Jumlah pengguna"]]){
    if(v[k]===""||!Number.isFinite(Number(v[k]))||Number(v[k])<=0)return $("#err").textContent=l+" harus berupa angka lebih dari 0."}
  const o={nama,kategori:$("#fKat").value,debit:+v.debit,durasi:+v.durasi,frekuensi:+v.frekuensi,pengguna:Math.round(+v.pengguna)};
  if(o.pengguna<1)return $("#err").textContent="Jumlah pengguna minimal 1 orang.";
  if(editId!==null){const f=S.data.find(x=>x.id===editId);Object.assign(f,o,{contoh:false});toast("Data diperbarui")}
  else{S.data.push({id:S.data.reduce((m,f)=>Math.max(m,f.id),0)+1,...o});toast("Data ditambahkan")}
  save();resetForm();render()});
$("#cancelBtn").onclick=resetForm;
$("#tbody").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.del){const f=S.data.find(x=>x.id==b.dataset.del);if(f&&confirm("Hapus “"+f.nama+"”?")){S.data=S.data.filter(x=>x.id!==f.id);save();render();toast("Data dihapus")}}
  if(b.dataset.edit){const f=S.data.find(x=>x.id==b.dataset.edit);editId=f.id;$("#fNama").value=f.nama;$("#fKat").value=f.kategori;$("#fDebit").value=f.debit;$("#fDur").value=f.durasi;$("#fFrek").value=f.frekuensi;$("#fUser").value=f.pengguna;$("#formTitle").textContent="Edit fasilitas";$("#saveBtn").textContent="Simpan perubahan";$("#cancelBtn").hidden=false;$("#fNama").focus();scrollTo(0,0)}});
$("#hBtn").onclick=()=>{const v=num($("#hVol").value),s=num($("#hSec").value);if(!v||!s){$("#hOut").textContent="Isi volume dan waktu > 0.";return}
  const q=v/s*60;$("#hOut").textContent="Q = "+fmt(q,2)+" L/menit";$("#fDebit").value=+q.toFixed(3)};
["#q","#fil"].forEach(s=>$(s).addEventListener("input",renderTable));
["#sDebit","#sDur","#sCat"].forEach(s=>$(s).addEventListener("input",()=>{renderSim();renderAnalisis()}));
$("#cIn").addEventListener("input",e=>{S.c=num(e.target.value);save();renderAnalisis()});
$("#tIn").addEventListener("input",e=>{S.tarif=num(e.target.value);save();renderDash();renderAnalisis()});
$("#clear").onclick=()=>{if(confirm("Hapus semua data fasilitas?")){S.data=[];save();render()}};
$("#reset").onclick=()=>{if(confirm("Ganti seluruh data dengan 4 data contoh?")){S.data=SAMPLE();save();render()}};
$("#csv").onclick=()=>{const h=["id","nama","kategori","debit_L_menit","durasi_menit","frekuensi_hari","pengguna_hari","volume_L_hari"],q=s=>'"'+String(s).replace(/"/g,'""')+'"';
  const r=S.data.map(f=>[f.id,q(f.nama),q(f.kategori),f.debit,f.durasi,f.frekuensi,f.pengguna,vol(f).toFixed(2)].join(","));
  r.push("",`"V_total (L/hari)",${total().toFixed(2)}`,`"V_bulan (m3/bulan)",${bulan(total()).toFixed(3)}`);
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+[h.join(","),...r].join("\n")],{type:"text/csv"}));a.download="aquacount-laporan.csv";a.click();URL.revokeObjectURL(a.href)};
$("#cIn").value=S.c;$("#tIn").value=S.tarif;go("dashboard");render();