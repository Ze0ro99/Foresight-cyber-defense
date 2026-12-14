"use client";

import { useEffect, useMemo, useState } from "react";
import { buildCyberDefenseIndicatorDraft, getCyberDefensePlaybooks } from "@/lib/cyber-defense-playbooks.mjs";
import PqcMigrationPlanner from "@/components/PqcMigrationPlanner";

type KevItem = {
  cveID:string; vendorProject:string; product:string; vulnerabilityName:string;
  shortDescription:string; requiredAction:string; dateAdded:string; dueDate:string;
  knownRansomwareCampaignUse:string; nvdUrl:string;
};
type KevPayload = {status:"ok"|"unavailable";fetchedAtUtc:string|null;vulnerabilities:KevItem[]};

export default function CyberDefensePlaybooks() {
  const [locale,setLocale]=useState<"en"|"ar">("en");
  const [items,setItems]=useState<KevItem[]>([]);
  const [fetchedAt,setFetchedAt]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  const [selected,setSelected]=useState<string[]>([]);
  const [draft,setDraft]=useState<any>(null);
  const [checked,setChecked]=useState<Record<string,boolean>>({});
  const [message,setMessage]=useState("");
  const copy=getCyberDefensePlaybooks(locale);
  const labels=useMemo(()=>locale==="ar"?{
    header:"مسارات الدفاع السيبراني",live:"كتالوج CISA KEV",loading:"جارٍ تحميل الكتالوج…",
    unavailable:"مصدر CISA غير متاح حالياً؛ القوائم الأساسية أدناه ما زالت متاحة.",
    choose:"اختر حتى خمسة مؤشرات CVE",generate:"إنشاء مسودة استجابة",selected:"محدد",
    evidence:"أدلة المصدر",tasks:"مهام مقترحة",owner:"تتطلب موافقة المالك",
    noSelection:"اختر مؤشراً أو أكثر لإنشاء مسودة.",copy:"نسخ المسودة",copied:"تم النسخ",
    noExecute:"مسودة فقط: لا يتم عزل أجهزة أو تطبيق تصحيحات أو تدوير أسرار أو تنفيذ عمليات.",
    stages:"قوائم الاستجابة الأساسية",due:"الموعد",catalogDate:"أضيف إلى الكتالوج"
  }:{
    header:"Cyber Defense Operations",live:"CISA KEV catalog",loading:"Loading the catalog…",
    unavailable:"CISA is unavailable; the core defensive checklists remain available below.",
    choose:"Select up to five CVE indicators",generate:"Generate response draft",selected:"selected",
    evidence:"Source evidence",tasks:"Proposed tasks",owner:"Owner approval required",
    noSelection:"Select one or more indicators to create a draft.",copy:"Copy draft",copied:"Copied",
    noExecute:"Draft only: no device isolation, patching, secret rotation or operational action is performed.",
    stages:"Core response playbooks",due:"Due",catalogDate:"Added to catalog"
  },[locale]);

  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/kev",{cache:"no-store",signal:controller.signal})
      .then(async response=>{
        const payload=await response.json() as KevPayload;
        if(!response.ok||payload.status!=="ok"||!Array.isArray(payload.vulnerabilities))throw new Error("KEV_UNAVAILABLE");
        setItems(payload.vulnerabilities);
        setFetchedAt(payload.fetchedAtUtc);
      })
      .catch(()=>setFailed(true))
      .finally(()=>setLoading(false));
    return ()=>controller.abort();
  },[]);

  const toggle=(id:string)=>{
    setSelected(current=>current.includes(id)?current.filter(x=>x!==id):current.length<5?[...current,id]:current);
  };
  const makeDraft=()=>{
    const result=buildCyberDefenseIndicatorDraft(items,selected,fetchedAt);
    if(result){setDraft(result);setChecked({});setMessage("");}
  };
  const copyDraft=async()=>{
    if(!draft)return;
    const body=[
      draft.title,draft.notice,"Evidence:",
      ...draft.evidence.map((x:any)=>x.cveID+" | "+x.vendorProject+" | "+x.product+" | "+(x.sourceUrl??"source unavailable")),
      "Tasks:",
      ...draft.tasks.map((x:any)=>(checked[x.id]?"[x]":"[ ]")+" "+x.cveID+" "+x.title+" — "+x.instruction)
    ].join("\n");
    try{await navigator.clipboard.writeText(body);setMessage(labels.copied);}
    catch{setMessage("Clipboard unavailable in this browser.");}
  };

  return <main className="page" dir={locale==="ar"?"rtl":"ltr"}>
    <div className="top">FORESIGHT PATHS · CYBER DEFENSE</div>
    <section className="card">
      <div className="cyber-head">
        <div><p>DEFENSIVE INTELLIGENCE WORKSPACE</p><h1>{labels.header}</h1><p>{copy.description}</p></div>
        <select aria-label="Language" value={locale} onChange={e=>setLocale(e.target.value as "en"|"ar")}><option value="en">English</option><option value="ar">العربية</option></select>
      </div>
      <div className="cyber-warning"><strong>{labels.noExecute}</strong><p>{copy.safety}</p></div>
      <section className="cyber-section">
        <div className="cyber-section-head"><h2>{labels.live}</h2><span className="cyber-badge">{loading?labels.loading:failed?"UNAVAILABLE":String(items.length)+" CVE"}</span></div>
        {failed&&<p className="cyber-muted">{labels.unavailable}</p>}
        {!loading&&!failed&&<p className="cyber-muted">{labels.choose} · {fetchedAt??"Catalog timestamp unavailable"}</p>}
        {items.map(item=><label className="kev-row" key={item.cveID}>
          <input type="checkbox" checked={selected.includes(item.cveID)} disabled={!selected.includes(item.cveID)&&selected.length>=5} onChange={()=>toggle(item.cveID)}/>
          <span className="kev-main"><strong>{item.cveID} · {item.vulnerabilityName}</strong>
          <small>{item.vendorProject} / {item.product} · {labels.catalogDate}: {item.dateAdded} · {labels.due}: {item.dueDate||"—"}</small></span>
          <a href={item.nvdUrl} target="_blank" rel="noopener noreferrer">NVD ↗</a>
        </label>)}
        <button className="cyber-button" disabled={!selected.length} onClick={makeDraft}>{labels.generate} ({selected.length}/5)</button>
      </section>
      {draft?<section className="cyber-section">
        <div className="cyber-section-head"><h2>{labels.evidence}</h2><button className="cyber-button secondary" onClick={()=>void copyDraft()}>{labels.copy}</button></div>
        <div className="cyber-warning">{draft.notice}</div>
        {draft.evidence.map((item:any)=><div className="cyber-evidence" key={item.cveID}>
          <strong>{item.cveID} — {item.vendorProject} / {item.product}</strong>
          <p>{item.vulnerabilityName}</p><small>{item.sourceUrl??"No per-CVE link supplied"} · {labels.due}: {item.dueDate??"—"}</small>
        </div>)}
        <h2>{labels.tasks}</h2>
        {draft.tasks.map((task:any)=><label className="cyber-task" key={task.id}>
          <input type="checkbox" checked={!!checked[task.id]} onChange={()=>setChecked(v=>({...v,[task.id]:!v[task.id]}))}/>
          <span><strong>{task.title} · {task.cveID}</strong><small>{task.instruction}</small><small>{labels.owner}</small></span>
        </label>)}
        {message&&<p className="cyber-muted" role="status">{message}</p>}
      </section>:<p className="cyber-muted">{labels.noSelection}</p>}
      <section className="cyber-section">
        <h2>{labels.stages}</h2>
        <div className="cyber-playbooks">
          {copy.stages.map((stage:any)=><article className="cyber-stage" key={stage.id}>
            <h3>{stage.title}</h3><p>{stage.objective}</p><small>{stage.when}</small>
            <ul>{stage.tasks.map((task:string,i:number)=><li key={i}>{task}</li>)}</ul>
            <p><strong>Exit:</strong> {stage.exit}</p>
          </article>)}
        </div>
      </section>
      <PqcMigrationPlanner />
    </section>
  </main>;
}
