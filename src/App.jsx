import React, { useEffect, useMemo, useState } from "react";
import { supabase, configured } from "./lib/supabase";
import { CalendarDays, ChevronLeft, ChevronRight, LogIn, LogOut, Plus, Save, Trash2, Users, AlertTriangle } from "lucide-react";

const TYPES = [
  { code:"CO", label:"Concediu de odihnă", color:"#dbeafe", ink:"#1d4ed8" },
  { code:"CP", label:"Compensații", color:"#fef3c7", ink:"#92400e" },
  { code:"CM", label:"Concediu medical", color:"#fee2e2", ink:"#b91c1c" },
  { code:"ZLP", label:"Zi liberă plătită", color:"#dcfce7", ink:"#166534" },
  { code:"cp", label:"Compensații speciale", color:"#f3e8ff", ink:"#7e22ce" }
];
const HOLIDAYS = ["Crăciun","Revelion","Vacanța de schi","Paște","1 Mai","Vacanța de toamnă"];
const pad = n => String(n).padStart(2,"0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dateLabel = s => new Date(`${s}T12:00:00`).toLocaleDateString("ro-RO",{day:"2-digit",month:"2-digit",year:"numeric"});
const plusDays = (s,n) => { const d=new Date(`${s}T12:00:00`); d.setDate(d.getDate()+n); return iso(d); };
const daysBetween = (a,b) => Math.round((new Date(`${b}T12:00:00`)-new Date(`${a}T12:00:00`))/86400000);
const emptyHoliday = name => ({name,start_date:"",end_date:"",priority:[]});

function App(){
  const [session,setSession]=useState(null), [email,setEmail]=useState(""), [password,setPassword]=useState("");
  const [month,setMonth]=useState(new Date().getMonth()), [year,setYear]=useState(new Date().getFullYear());
  const [tab,setTab]=useState("calendar"), [employees,setEmployees]=useState([]), [absences,setAbsences]=useState([]);
  const [holidays,setHolidays]=useState(HOLIDAYS.map(emptyHoliday)), [anchor,setAnchor]=useState("2026-01-01"), [anchorShift,setAnchorShift]=useState("Zi");
  const [newName,setNewName]=useState(""), [absence,setAbsence]=useState({employee_id:"",type:"CO",start_date:"",end_date:""});
  const [holidayYear,setHolidayYear]=useState(new Date().getFullYear()), [busy,setBusy]=useState(false), [notice,setNotice]=useState("");
  const adminEmail=(import.meta.env.VITE_ADMIN_EMAIL||"").toLowerCase();

  useEffect(()=>{ if(!configured)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
  useEffect(()=>{ if(!configured)return; loadData(); },[session, holidayYear]);
  async function loadData(){
    setBusy(true);
    const [e,a,h,r]=await Promise.all([
      supabase.from("employees").select("*").eq("active",true).order("name"),
      supabase.from("absences").select("*, employees(name)").order("start_date"),
      supabase.from("holiday_periods").select("*").eq("year",holidayYear),
      supabase.from("settings").select("*").eq("id",1).maybeSingle()
    ]);
    if(e.data)setEmployees(e.data); if(a.data)setAbsences(a.data);
    if(h.data?.length){setHolidays(HOLIDAYS.map(n=>{const x=h.data.find(v=>v.name===n);return x?{...x,priority:x.priority||[]}:emptyHoliday(n)}));}
    if(r.data){setAnchor(r.data.rotation_anchor_date||"2026-01-01");setAnchorShift(r.data.rotation_anchor_shift||"Zi");}
    setBusy(false);
  }
  const isAdmin=Boolean(session?.user?.email && adminEmail && session.user.email.toLowerCase()===adminEmail);
  async function signIn(e){e.preventDefault();const {error}=await supabase.auth.signInWithPassword({email,password});setNotice(error?.message||"Autentificare reușită.");}
  async function signOut(){await supabase.auth.signOut();setSession(null);}
  async function addEmployee(e){e.preventDefault();if(!newName.trim())return;const {error}=await supabase.from("employees").insert({name:newName.trim()});if(error)setNotice(error.message);else{setNewName("");loadData();}}
  async function addAbsence(e){e.preventDefault();if(!absence.employee_id||!absence.start_date||!absence.end_date||absence.end_date<absence.start_date)return;const {error}=await supabase.from("absences").insert(absence);if(error)setNotice(error.message);else{setAbsence({employee_id:"",type:"CO",start_date:"",end_date:""});loadData();}}
  async function deleteAbsence(id){const {error}=await supabase.from("absences").delete().eq("id",id);if(error)setNotice(error.message);else loadData();}
  async function saveHoliday(h){const {error}=await supabase.from("holiday_periods").upsert({...h,year:holidayYear},{onConflict:"name,year"});setNotice(error?.message||"Perioada a fost salvată.");loadData();}
  async function saveRotation(){const {error}=await supabase.from("settings").upsert({id:1,rotation_anchor_date:anchor,rotation_anchor_shift:anchorShift});setNotice(error?.message||"Regula de rotație a fost salvată.");}
  const monthDays=useMemo(()=>{const first=new Date(year,month,1),count=new Date(year,month+1,0).getDate();return Array.from({length:count},(_,i)=>iso(new Date(year,month,i+1)));},[month,year]);
  function shiftFor(date){const delta=daysBetween(anchor,date);const cycle=((delta%4)+4)%4;const sequence=anchorShift==="Zi"?["Zi","Noapte","Liber","Liber"]:["Noapte","Liber","Liber","Zi"];return sequence[cycle];}
  function absencesOn(date){return absences.filter(a=>a.start_date<=date&&a.end_date>=date);}
  const monthName=new Date(year,month,1).toLocaleDateString("ro-RO",{month:"long",year:"numeric"});
  if(!configured)return <SetupScreen/>;
  return <main className="shell">
    <header className="top"><div><div className="eyebrow">PLANIFICARE ȘI EVIDENȚĂ</div><h1>Evidența echipei</h1><p>Program 12/24 – 12/48 · schimburi de 12 ore</p></div><div className="top-actions">{session?<><span className="user">{session.user.email}</span><button className="outline" onClick={signOut}><LogOut size={16}/> Ieșire</button></>:<span className="public">Acces public · doar vizualizare</span>}</div></header>
    {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice} ×</div>}
    <nav className="tabs"><button className={tab==="calendar"?"active":""} onClick={()=>setTab("calendar")}><CalendarDays size={16}/> Tabel ture</button><button className={tab==="holidays"?"active":""} onClick={()=>setTab("holidays")}>Priorități vacanțe</button>{isAdmin&&<button className={tab==="manage"?"active":""} onClick={()=>setTab("manage")}><Users size={16}/> Administrare</button>}</nav>
    {tab==="calendar"&&<section className="panel">
      <div className="panel-head"><div><h2>Tabel lunar</h2><p>Zi: 07:00–19:00 · Noapte: 19:00–07:00 (ziua următoare)</p></div><div className="month-nav"><button onClick={()=>{if(month===0){setMonth(11);setYear(year-1)}else setMonth(month-1)}}><ChevronLeft/></button><strong>{monthName}</strong><button onClick={()=>{if(month===11){setMonth(0);setYear(year+1)}else setMonth(month+1)}}><ChevronRight/></button></div></div>
      <div className="table-wrap"><table><thead><tr><th>Data</th><th>Ziua</th><th>Schimb</th><th>Persoane libere</th><th>CO</th><th>CP</th><th>CM</th><th>ZLP</th><th>cp</th><th>Limită</th></tr></thead><tbody>
      {monthDays.map(d=>{const list=absencesOn(d),count=list.length,shift=shiftFor(d),dayName=new Date(`${d}T12:00:00`).toLocaleDateString("ro-RO",{weekday:"long"});return <tr key={d} className={count>5?"over":""}><td><b>{dateLabel(d)}</b></td><td className="capitalize">{dayName}</td><td><span className={`shift ${shift.toLowerCase()}`}>{shift==="Zi"?"07–19":shift==="Noapte"?"19–07":"Repaus"}</span></td><td>{list.length?list.map(a=><span className="person" key={a.id}>{a.employees?.name||"—"}</span>):<span className="muted">—</span>}</td>{TYPES.map(t=><td key={t.code}>{list.filter(a=>a.type===t.code).map(a=><span key={a.id} className="tag" style={{background:t.color,color:t.ink}}>{a.employees?.name}</span>)}</td>)}<td>{count>5?<span className="warning"><AlertTriangle size={14}/> {count} / 5</span>:<span className="ok">{count} / 5</span>}</td></tr>})}
      </tbody></table></div><div className="legend">{TYPES.map(t=><span key={t.code}><i style={{background:t.color}}/>{t.code} – {t.label}</span>)}</div>
    </section>}
    {tab==="holidays"&&<section className="panel"><div className="panel-head"><div><h2>Priorități vacanțe</h2><p>Perioadele și ordinea se pot actualiza în fiecare an.</p></div><label>An <input className="year" type="number" value={holidayYear} onChange={e=>setHolidayYear(Number(e.target.value))}/></label></div>
      <div className="holiday-grid">{holidays.map((h,i)=><HolidayEditor key={`${holidayYear}-${h.name}`} holiday={h} employees={employees} admin={isAdmin} onSave={saveHoliday}/>)}</div>
    </section>}
    {tab==="manage"&&isAdmin&&<section className="panel"><h2>Administrare</h2><div className="manage-grid"><div className="subpanel"><h3>Adaugă coleg</h3><form onSubmit={addEmployee} className="inline-form"><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Nume și prenume" required/><button className="primary"><Plus size={16}/> Adaugă</button></form><ul className="employee-list">{employees.map(e=><li key={e.id}>{e.name}</li>)}</ul></div>
      <div className="subpanel"><h3>Adaugă perioadă de absență</h3><form onSubmit={addAbsence} className="form-grid"><label>Angajat<select value={absence.employee_id} onChange={e=>setAbsence({...absence,employee_id:e.target.value})} required><option value="">Alege colegul</option>{employees.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label><label>Tip<select value={absence.type} onChange={e=>setAbsence({...absence,type:e.target.value})}>{TYPES.map(t=><option value={t.code} key={t.code}>{t.code} – {t.label}</option>)}</select></label><label>De la<input type="date" value={absence.start_date} onChange={e=>setAbsence({...absence,start_date:e.target.value})} required/></label><label>Până la<input type="date" value={absence.end_date} onChange={e=>setAbsence({...absence,end_date:e.target.value})} required/></label><button className="primary wide"><Plus size={16}/> Salvează absența</button></form></div>
      <div className="subpanel"><h3>Rotația turelor</h3><p className="muted small">Model inițial: Zi → 24 h repaus → Noapte → 48 h repaus. Se raportează la data de referință.</p><div className="form-grid"><label>Data de referință<input type="date" value={anchor} onChange={e=>setAnchor(e.target.value)}/></label><label>Schimb în data de referință<select value={anchorShift} onChange={e=>setAnchorShift(e.target.value)}><option>Zi</option><option>Noapte</option></select></label><button className="primary wide" onClick={saveRotation}><Save size={16}/> Salvează rotația</button></div></div>
      <div className="subpanel"><h3>Absențe înregistrate</h3><div className="absence-list">{absences.map(a=><div key={a.id}><span><b>{a.employees?.name}</b> · {a.type} · {dateLabel(a.start_date)} – {dateLabel(a.end_date)}</span><button className="icon-btn" title="Șterge" onClick={()=>deleteAbsence(a.id)}><Trash2 size={16}/></button></div>)}</div></div></div></section>}
    {!session&&<section className="login-strip"><div><b>Ești administrator?</b><span>Autentifică-te pentru a modifica datele.</span></div><form onSubmit={signIn}><input type="email" placeholder="E-mail" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" placeholder="Parolă" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary"><LogIn size={16}/> Autentificare</button></form></section>}
    <footer>Aplicație de evidență a echipei · {busy?"Se încarcă…":"Date sincronizate"}</footer>
  </main>;
}
function HolidayEditor({holiday:h,employees,admin,onSave}){
 const [value,setValue]=useState(h);
 useEffect(()=>setValue(h),[h]);
 const [selected,setSelected]=useState("");
 function move(i,dir){const p=[...value.priority];const j=i+dir;if(j<0||j>=p.length)return;[p[i],p[j]]=[p[j],p[i]];setValue({...value,priority:p});}
 return <article className="holiday-card"><h3>{h.name}</h3><div className="date-pair"><label>De la<input type="date" disabled={!admin} value={value.start_date||""} onChange={e=>setValue({...value,start_date:e.target.value})}/></label><label>Până la<input type="date" disabled={!admin} value={value.end_date||""} onChange={e=>setValue({...value,end_date:e.target.value})}/></label></div><h4>Ordinea priorității</h4>{value.priority?.length?<ol className="priority">{value.priority.map((id,i)=>{const emp=employees.find(e=>e.id===id);return <li key={id}><span>{emp?.name||"Angajat indisponibil"}</span>{admin&&<span className="move"><button onClick={()=>move(i,-1)}>↑</button><button onClick={()=>move(i,1)}>↓</button><button onClick={()=>setValue({...value,priority:value.priority.filter(x=>x!==id)})}>×</button></span>}</li>})}</ol>:<p className="muted small">Lista nu a fost completată.</p>}{admin&&<><div className="add-priority"><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Adaugă persoană…</option>{employees.filter(e=>!value.priority?.includes(e.id)).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><button onClick={()=>{if(selected){setValue({...value,priority:[...(value.priority||[]),selected]});setSelected("")}}}>+</button></div><button className="primary save-holiday" onClick={()=>onSave(value)}><Save size={15}/> Salvează</button></>}</article>
}
function SetupScreen(){return <main className="setup"><div className="setup-card"><div className="eyebrow">CONFIGURARE NECESARĂ</div><h1>Evidența echipei</h1><p>Aplicația este pregătită, dar trebuie conectată la proiectul Supabase înainte de a putea încărca și salva date.</p><ol><li>Creează proiectul Supabase.</li><li>Rulează scriptul <code>supabase/schema.sql</code> din SQL Editor.</li><li>Copiază <code>.env.example</code> în <code>.env</code> și completează URL-ul și cheia publică.</li><li>Configurează e-mailul administratorului în <code>VITE_ADMIN_EMAIL</code>.</li></ol><p>Pașii detaliați sunt în README.md.</p></div></main>}
export default App;
