import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { READINESS_PAGES, READINESS_NOTE, READINESS_CTA, readinessPath } from '../data/briefReadiness.js';
import { recordReadinessIntent } from '../lib/briefReadiness.js';
const pages=READINESS_PAGES as Record<string,{kind:string,title:string,items:string[]}>;
function Checklist({path,config}:{path:string,config:{kind:string,title:string,items:string[]}}){
  const [selected,setSelected]=useState<string[]>([]);
  const next=readinessPath(path)!;
  return <section id="brief-readiness" aria-labelledby="brief-readiness-heading" className="not-prose my-10 rounded-xl border border-fann-gold/40 bg-fann-charcoal-light p-5 md:p-8">
    <h2 id="brief-readiness-heading" className="font-serif text-2xl md:text-3xl text-white font-semibold mb-2">{config.title}</h2>
    <p className="text-gray-300 mb-5">{READINESS_NOTE}</p>
    <fieldset><legend className="sr-only">Select the project details you already have</legend>
      <div className="grid gap-3 md:grid-cols-2">{config.items.map(item=><label key={item} className="flex items-start gap-3 min-h-[48px] cursor-pointer border border-white/15 rounded-md p-3 text-white"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-fann-gold" checked={selected.includes(item)} onChange={e=>setSelected(old=>e.target.checked?[...old,item]:old.filter(x=>x!==item))}/><span className="leading-relaxed">{item}</span></label>)}</div>
    </fieldset>
    <div className="mt-6 flex flex-wrap items-center gap-4"><p aria-live="polite" className="m-0 text-gray-300"><strong className="text-fann-gold">{selected.length}/{config.items.length}</strong> details ready. {selected.length===config.items.length?'Your initial brief is prepared.':'You can submit a partial brief.'}</p>{next.startsWith('#')?<a className="min-h-[48px] inline-flex items-center rounded-full bg-fann-gold text-black font-bold px-5 py-3" href={next} onClick={()=>recordReadinessIntent(path,selected.length)}>{READINESS_CTA}</a>:<Link className="min-h-[48px] inline-flex items-center rounded-full bg-fann-gold text-black font-bold px-5 py-3" to={next} onClick={()=>recordReadinessIntent(path,selected.length)}>{READINESS_CTA}</Link>}</div>
  </section>;
}
export default function BriefReadiness(){const {pathname}=useLocation(); const path=pathname.replace(/\/$/,'')||'/';const config=pages[path];return config?<Checklist key={path} path={path} config={config}/>:null;}
