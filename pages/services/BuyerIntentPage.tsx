import BriefReadiness from '../../components/BriefReadiness';
import ContextualBuyerLinks from '../../components/ContextualBuyerLinks';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import AnimatedPage from '../../components/AnimatedPage';
import SEO, { FannCredentials } from '../../components/SEO';
import ServicePageLayout from '../../components/ServicePageLayout';
import FaqAccordion from '../../components/FaqAccordion';
import buyerPages from '../../data/buyerPages.json';
import searchPriorityPages from '../../data/searchPriorityPages.json';
import { buyerPageSchema } from '../../data/buyerPageSchema.js';
import { quotePathForShowGuide } from '../../data/showGuideQuote.js';

const slugify=(text:string)=>String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const rt=(text:string,cls?:string)=>String(text||'').split('\n\n').map((para,i)=><p key={i} className={cls}>{para.split(/(\[[^\]]+\]\([^)\s]+\))/g).map((part,j)=>{const m=/^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);if(!m)return part;const href=m[2].replace(/^https:\/\/fann\.ae/,'');return href.startsWith('/')?<Link key={j} to={href}>{m[1]}</Link>:<a key={j} href={href}>{m[1]}</a>;})}</p>);
const BuyerIntentPage: React.FC = () => {
 const { pathname, hash } = useLocation();
 const path=pathname.replace(/\/$/, "");
 React.useEffect(() => {
  if (path !== '/dwtc-exhibition-stand-design-dubai' || hash !== '#missed-the-mro-middle-east-or-aime-2027-stand-plan-deadline') return;
  const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  return () => window.cancelAnimationFrame(frame);
 }, [path, hash]);
 const page: any=searchPriorityPages[path as keyof typeof searchPriorityPages] || buyerPages[path as keyof typeof buyerPages];
 if(!page) return null;
 const sectionId=(heading:string,index:number)=>page.lang==='ar' ? `section-${index+1}` : slugify(heading);
 const contentsLabel=page.lang==='ar' ? 'محتويات الصفحة' : 'On this page';
 const actionPath=quotePathForShowGuide(path, path === "/fit-out-company-dubai" ? "/contact#commercial-fit-out-brief" : page.actionPath || "/exhibition-stand-quote");
 return <AnimatedPage><div className="buyer-intent-page" lang={page.lang || "en"} dir={page.direction || "ltr"}><style>{`.buyer-intent-page[dir="rtl"] { text-align: right; } .buyer-intent-page[dir="rtl"] button { text-align: right; gap: 1rem; } .buyer-intent-page[dir="rtl"] ol { gap: .5rem; flex-wrap: wrap; } .buyer-intent-page[dir="rtl"] ol li { margin: 0; } .buyer-intent-page h2, .buyer-intent-page button[aria-expanded] { scroll-margin-top: 112px; } .buyer-intent-page #missed-the-mro-middle-east-or-aime-2027-stand-plan-deadline { scroll-margin-top: 112px; }`}</style><SEO title={page.title} description={page.description} schema={buyerPageSchema(path,page)} image={page.hero ? 'https://fann.ae'+page.hero : undefined}/>
 <ServicePageLayout heroImage={page.hero} heroAltText={page.heroAlt || page.heading} pageTitle={page.heading} pageDescription={page.subheading || "A design brief built around your products, visitor journey and actual venue allocation."} heroAction={{label:page.action,path:actionPath}} breadcrumbs={[{name:page.homeLabel || 'Home',path:'/'},{name:page.servicesLabel || 'Services',path:'/services'},{name:page.breadcrumb || 'Stand design Abu Dhabi',path}]}>
 <p className="text-sm">{page.heroCaption}</p>{page.intro && rt(page.intro,'lead')}
 <BriefReadiness />
 <nav aria-label={contentsLabel} className="not-prose border border-white/15 rounded-lg p-5 my-8"><h2 className="font-serif text-xl text-fann-gold mb-3">{contentsLabel}</h2><ul className="space-y-2">{page.sections.map((section,index)=><li key={section.heading}><a href={'#'+sectionId(section.heading,index)} className="text-fann-gold underline">{section.heading}</a></li>)}{page.proof && page.proof.length>0 && <li><a href="#completed-stands" className="text-fann-gold underline">{page.proofHeading || "Completed stands to inform your design brief"}</a></li>}<li><a href="#get-a-proposal" className="text-fann-gold underline">{page.proposalHeading || "Turn the design brief into a scoped proposal"}</a></li><li><a href="#frequently-asked-questions" className="text-fann-gold underline">{page.faqHeading || "Frequently asked questions"}</a></li><li><a href="#continue-planning" className="text-fann-gold underline">{page.relatedHeading || "Continue planning your exhibition stand"}</a></li><li><a href="#planning-sources" className="text-fann-gold underline">{page.sourcesHeading || "Venue planning source"}</a></li></ul></nav>
 {path === '/exhibition-stand-builders-dubai' && <FannCredentials/>}
 {page.sections.map((section,index)=><section key={section.heading} id={sectionId(section.heading,index)}><h2>{section.heading}</h2>{rt(section.text)}{path === '/exhibition-stand-design-abu-dhabi' && section.heading === 'Planning for ADNEC or another Abu Dhabi venue' && <p><Link to="/adnec-exhibition-stand-design-abu-dhabi">ADNEC Centre Abu Dhabi stand planning guide</Link></p>}{'items' in section && section.items && <ul>{section.items.map(item=><li key={item}>{item}</li>)}</ul>}</section>)}
 {page.eventsList && page.eventsList.length>0 && <><h2>{page.eventsHeading || "Upcoming events at the venue"}</h2><p>{page.eventsNote}</p><ul>{page.eventsList.map(ev=><li key={ev.name+ev.dates}><strong>{ev.dates}</strong>{' - '}{ev.path ? <Link to={ev.path}>{ev.name}</Link> : ev.name}{ev.hall ? ' ('+ev.hall+')' : ''}{ev.note ? ' - '+ev.note : ''}</li>)}</ul></>}
 {page.proof && page.proof.length>0 && <><h2 id="completed-stands">{page.proofHeading || "Completed stands to inform your design brief"}</h2><p>{page.proofNote}</p></>}
 {page.proof && page.proof.length>0 && <div className="not-prose grid md:grid-cols-2 gap-6 my-8">{page.proof.map(proof=><article key={proof.path} className="border border-white/20 rounded-lg overflow-hidden"><Link to={proof.path}><img src={proof.image} alt={proof.name+', '+proof.location} className="w-full aspect-[4/3] object-cover" loading="lazy" width="800" height="600"/><div className="p-5"><h3 className="font-serif text-xl text-fann-gold">{proof.name}</h3><p className="text-sm mt-2">{proof.location}</p><p className="mt-3 text-base">{proof.text}</p><span className="inline-block mt-4 text-fann-gold underline">{page.proofLinkLabel || "View completed stand"}</span></div></Link></article>)}</div>}
 {page.proofGallery && <><h2>{page.proofGallery.heading}</h2><p>{page.proofGallery.note}</p><div className="not-prose grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 my-8">{page.proofGallery.items.map(item=><figure key={item.src} className="rounded-lg bg-fann-charcoal-light border border-white/10 overflow-hidden"><div className="p-2 flex items-center justify-center"><img src={item.src} alt={item.caption+', FANN project archive photograph'} loading="lazy" decoding="async" width={item.width} height={item.height} className="max-w-full h-auto mx-auto"/></div><figcaption className="px-3 pb-3 text-xs text-white leading-snug">{item.caption}</figcaption></figure>)}</div></>}
 <div className="not-prose border border-fann-gold/40 p-6 my-10 rounded-lg"><h2 id="get-a-proposal" className="font-serif text-2xl text-fann-gold mb-4">{page.proposalHeading || "Turn the design brief into a scoped proposal"}</h2>{rt(page.proposalText || "Share the show, dimensions, open sides, products and deadlines. Add your floor plan if available.","mb-5")}<Link to={actionPath} className="inline-flex min-h-[48px] items-center rounded-full bg-fann-gold text-black font-bold px-6 py-3">{page.action}</Link></div>
 {path === '/fit-out-company-dubai' && <section className="not-prose border border-fann-gold/40 p-6 my-8 rounded-lg" aria-labelledby="fitout-drawings-title">
  <h2 id="fitout-drawings-title" className="font-serif text-2xl text-fann-gold mb-3">Have a floor plan or drawings?</h2>
  <p className="mb-4">Email your files to business@fann.ae with the building name, approximate area, current condition, work needed and target date. If you do not have drawings yet, use the brief form above.</p>
  <a href="mailto:business@fann.ae?subject=Dubai%20office%20fit-out%20brief" className="inline-flex min-h-[48px] items-center rounded-full bg-fann-gold text-black font-bold px-6 py-3">Email your fit-out floor plan</a>
  <p className="text-sm mt-3">Opens your email app. Attach your files before sending. The website contact form does not accept file uploads.</p>
 </section>}
 <ContextualBuyerLinks />
 <div id="frequently-asked-questions"><FaqAccordion faqs={page.faqs} heading={page.faqHeading}/></div>
 <h2 id="continue-planning">{page.relatedHeading || "Continue planning your exhibition stand"}</h2><ul>{page.related.map(link=><li key={link.path}><Link to={link.path}>{link.label}</Link></li>)}</ul>
 <h2 id="planning-sources">{page.sourcesHeading || "Venue planning source"}</h2>{page.sources.map(source=><p key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a><br/>{source.note}</p>)}
 </ServicePageLayout></div></AnimatedPage>;
};
export default BuyerIntentPage;
