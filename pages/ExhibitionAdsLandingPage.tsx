import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { readShowGuide } from '../data/showGuideQuote.js';
import SEO from '../components/SEO';
import { submitLead, isInternalLeadTest, type LeadPayload, type LeadResult } from '../lib/submitLead';
import { validateLeadPhone, isWorkEmail, WORK_EMAIL_ERROR } from '../lib/leadValidation';
import HeardAboutField from '../components/HeardAboutField';
import PhoneInput from '../components/PhoneInput';

// Existing gtag loader is in index.html. This route adds only the Ads destination.
const ADS_CONVERSION_LABEL = 'AW-17220461597/VUwgCIrGhoYdEJ3IrZNA';

function gtag_report_conversion(payload: LeadPayload, result?: LeadResult, url?: string) {
  if (!result || result.internalTest || isInternalLeadTest(payload)) return false;
  const gtag = (window as any).gtag;
  if (typeof gtag !== 'function') return false;
  const callback = () => { if (url) window.location.assign(url); };
  gtag('event', 'conversion', {
    send_to: ADS_CONVERSION_LABEL,
    transaction_id: result.submissionId,
    value: 1.0,
    currency: 'AED',
    event_callback: callback,
  });
  return false;
}

const whatsappUrl = "https://wa.me/971505667502?text=Hi+FANN%2C+I%27d+like+3+free+stand+designs+within+24+hours.+My+show%2C+stand+size+and+brief+are%3A";
const photos = [
  { src: '/images/stands/1-trevos-light-middle-east.webp', alt: 'TREVOS exhibition stand at Light Middle East, Dubai (2023), built by FANN', title: 'TREVOS - Light Middle East 2023', link: '/portfolio/trevos-light-middle-east' },
  { src: '/images/stands/2-bayara-gulfood.webp', alt: 'Bayara exhibition stand at Gulfood, Dubai (2020), built by FANN', title: 'Bayara - Gulfood 2020', link: '/portfolio/bayara-gulfood' },
  { src: '/images/stands/6-geven-aircraft-interiors.webp', alt: 'Geven exhibition stand at Aircraft Interiors Middle East, Dubai (2025), built by FANN', title: 'Geven - Aircraft Interiors Middle East 2025', link: '/portfolio/geven-aircraft-interiors' },
];

const openSideOptions = [
  { value: '1 side open (in-line)', closed: ['top', 'left', 'right'] },
  { value: 'Corner (front + right open)', closed: ['top', 'left'] },
  { value: 'Corner (front + left open)', closed: ['top', 'right'] },
  { value: '3 sides open (peninsula)', closed: ['top'] },
  { value: '4 sides open (island)', closed: [] },
];
function StandDiagram({ closed }: { closed: string[] }) {
  const edges = { top: [8,8,40,8], right: [40,8,40,40], bottom: [8,40,40,40], left: [8,8,8,40] };
  return <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0" aria-hidden="true"><rect x="8" y="8" width="32" height="32" fill="#171717" />{Object.entries(edges).map(([side, points]) => <line key={side} x1={points[0]} y1={points[1]} x2={points[2]} y2={points[3]} stroke={closed.includes(side) ? '#f5f2eb' : '#c9a962'} strokeWidth={closed.includes(side) ? 4 : 2} strokeDasharray={closed.includes(side) ? undefined : '3 3'} />)}</svg>;
}

const fieldClass = 'mt-1 w-full rounded-sm border !border-[#777] !bg-[#171717] px-3 py-3 text-base !text-[#f5f2eb] placeholder:!text-[#aaa49b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a962]';

export default function ExhibitionAdsLandingPage() {
  const { search } = useLocation();
  const showGuide = readShowGuide(search);
  const ar = new URLSearchParams(search).get('lang') === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const sideLabels = ['واجهة واحدة مفتوحة', 'زاوية (الأمام واليمين مفتوحان)', 'زاوية (الأمام واليسار مفتوحان)', 'ثلاث واجهات مفتوحة', 'أربع واجهات مفتوحة (جزيرة)'];
  const sideLabel = (value: string) => ar ? sideLabels[openSideOptions.findIndex(option => option.value === value)] || value : value;
  const arWhatsApp = 'https://wa.me/971505667502?text=' + encodeURIComponent(showGuide ? 'مرحباً FANN، أود مناقشة جناحي في معرض ' + showGuide.show + '، ومقاس الجناح وتفاصيله:' : 'مرحباً FANN، أود الحصول على ثلاثة تصاميم مجانية خلال 24 ساعة. اسم المعرض ومقاس الجناح وتفاصيله:');
  const briefWhatsAppUrl = ar ? arWhatsApp : showGuide ? 'https://wa.me/971505667502?text=' + encodeURIComponent("Hi FANN, I'd like to discuss my " + showGuide.show + " stand. My stand size and brief are:") : whatsappUrl;
  const [form, setForm] = useState({ name: '', phone: '', email: '', showName: showGuide?.show || '', standSize: '', openSides: '', brief: '', heardAbout: '', heardAboutOther: '' });
  const [floorPlan, setFloorPlan] = useState<File | null>(null);
  const floorPlanRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const confirmationRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = confirmationRef.current;
    if (!sent || !heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [sent]);
  const [error, setError] = useState('');
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || sent) return;
    if (!form.phone.trim()) { setError(t('Phone number is required.', 'رقم الهاتف مطلوب.')); return; }
    if (!form.email.trim()) { setError(t('Email is required.', 'البريد الإلكتروني مطلوب.')); return; }
    const phoneError = validateLeadPhone(form.phone, (form as any).phoneCountry || 'AE');
    if (phoneError) { setError(ar ? 'يرجى إدخال رقم هاتف صحيح وكامل حسب الدولة المختارة.' : phoneError); return; }
    if (!isWorkEmail(form.email)) { setError(ar ? 'يرجى استخدام بريد العمل الإلكتروني لطلبات الشركات.' : WORK_EMAIL_ERROR); return; }
    setBusy(true); setError('');
    let floorPlanUploadCompleted = !floorPlan;
    try {
      let floorPlanUrl = '';
      if (floorPlan) {
        const ext = floorPlan.name.split('.').pop()?.toLowerCase() || '';
        const types: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
        const request = async (body: unknown) => {
          const r = await fetch('/api/floor-plan-upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          const d = await r.json();
          if (!r.ok || !d.success) throw new Error(d.error || 'Floor plan upload failed. Your request has not been sent.');
          return d;
        };
        const start = await request({ action: 'start', name: floorPlan.name, size: floorPlan.size, type: types[ext] });
        const multipart = new FormData(); multipart.append('cacheControl', '0'); multipart.append('', new Blob([floorPlan], { type: types[ext] }), floorPlan.name);
        const upload = await fetch(start.uploadUrl, { method: 'PUT', body: multipart });
        if (!upload.ok) throw new Error('Floor plan upload failed. Your request has not been sent. Please retry.');
        const finish = await request({ action: 'finish', path: start.path });
        floorPlanUrl = finish.downloadUrl;
        floorPlanUploadCompleted = true;
      }
      const leadPayload: LeadPayload = {
        // Keep the intake and analytics identifier stable; it is not the public promise.
        formType: 'Google Ads exhibition landing - 3 designs within 48 hours',
        name: form.name.trim(), phone: form.phone.trim(), phoneCountry: (form as any).phoneCountry || 'AE', email: form.email.trim(), message: form.brief.trim(),
        details: {
          source: showGuide ? 'FANN show guide' : 'FANN exhibition stand quote',
          ...(showGuide ? { showGuidePath: showGuide.route } : {}),
          heardAbout: form.heardAbout, heardAboutOther: form.heardAbout === 'Other' ? form.heardAboutOther : '',
          floorPlan: floorPlanUrl, floorPlanFilename: floorPlan?.name || '', floorPlanLinkExpires: floorPlanUrl ? '30 days' : '',
          offer: '3D stand concepts from your show brief',
          showName: form.showName.trim(), standSize: form.standSize.trim(), openSides: form.openSides,
          portfolioReference: new URLSearchParams(search).get('ref')?.slice(0, 160) || '',
          campaign: new URLSearchParams(window.location.search).get('utm_campaign') || '',
        },
      };
      const delivery = await submitLead(leadPayload);
      gtag_report_conversion(leadPayload, delivery); // Confirmed delivery only; internal tests stay excluded.
      setSent(true);
    } catch (err: any) {
      const message = typeof err?.message === 'string' ? err.message.trim() : '';
      // The form still uses its existing delivery route. Keep the visitor fallback
      // on the already-published phone channels rather than suggesting Sales email.
      setError(floorPlan && !floorPlanUploadCompleted ? t('Your optional floor plan could not be uploaded. Remove it and submit your request, or try the upload again. You can send the plan on WhatsApp separately.', 'تعذر رفع المخطط الاختياري. يمكنك إزالته وإرسال الطلب، أو إعادة محاولة الرفع. ويمكنك إرسال المخطط عبر واتساب لاحقاً.') : ar ? 'تعذر إرسال الطلب. يرجى المحاولة مجدداً أو التواصل معنا عبر الهاتف أو واتساب.' : message.replace(/ or email sales@fann\.ae\.?$/i, '.') || 'Your request could not be sent. Please call or WhatsApp us.');
    } finally { setBusy(false); }
  }
  const fields: { key: keyof typeof form; label: string; type?: string; hint?: string }[] = [
    { key: 'name', label: t('Name', 'الاسم'), hint: t('Your name', 'اسمك') },
    { key: 'phone', label: t('Phone', 'رقم الهاتف'), type: 'tel', hint: '+971 50 123 4567' },
    { key: 'email', label: t('Work email', 'البريد الإلكتروني للعمل'), type: 'email', hint: 'you@company.com' },
    { key: 'showName', label: t('Show (optional)', 'اسم المعرض (اختياري)'), hint: t('e.g. GITEX', 'مثلاً: أديبك') },
    { key: 'standSize', label: t('Size (optional)', 'مساحة الجناح (اختياري)'), hint: t('e.g. 18 sqm', 'مثلاً: 18 م²') },
  ];
  return <>
    <SEO title="3 free stand designs within 24 hours" description="Get 3 free stand designs within 24 hours. Choose the design you want, then receive a quote. FANN designs and builds exhibition stands in the UAE." />
    <div className="ads-landing-page">
    <section lang={ar ? "ar" : "en"} dir={ar ? "rtl" : "ltr"} className="bg-[#111111] px-5 pb-10 pt-[5.5rem] text-[#f5f2eb] md:pb-14 md:pt-28">
      <div className="mx-auto grid max-w-6xl items-start gap-5 lg:grid-cols-[1fr_440px] lg:gap-12">
        <div className="lg:pt-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-[#c9a962]">{t('Custom exhibition stands', 'أجنحة معارض مخصصة')}</p>
          <h1 className="max-w-2xl font-serif text-[1.75rem] font-bold leading-[1.12] md:text-5xl lg:text-[3.5rem]">{t('3 free stand designs within 24 hours', '3 تصاميم مجانية لجناحك خلال 24 ساعة')}</h1>
          <p className="mt-3 max-w-xl text-sm md:text-base md:mt-6 md:text-lg leading-relaxed text-[#d4d1cb]">{t('Send your event brief. Get 3 free stand designs within 24 hours. Choose the one you want, then receive a quote for that design.', 'أرسل تفاصيل مشاركتك في المعرض لتحصل على 3 تصاميم مجانية خلال 24 ساعة. اختر التصميم الذي يناسبك، ثم احصل على عرض سعر لهذا التصميم.')}</p>
          <p className="mt-2 text-xs md:text-sm text-[#e1c78d]">{t('In-house design, fabrication and installation across the UAE. Scope and price agreed before production.', 'تصميم وتصنيع وتركيب داخل الإمارات. يتم الاتفاق على نطاق العمل والسعر قبل بدء التصنيع.')}</p><a href="#brief" className="mt-4 inline-flex min-h-[48px] items-center rounded-sm bg-[#c9a962] px-5 py-3 font-bold text-black">{t('Get My 3 Free Designs', 'احصل على تصاميمي الثلاثة المجانية')}</a>
          <div className="mt-3 flex flex-wrap gap-2 md:mt-5 md:gap-3">
            <a href="tel:+971505667502" data-track="ads-call" className="rounded-sm border border-[#c9a962] px-3 py-2 text-sm font-semibold md:px-5 md:py-3 md:text-base text-[#e1c78d] hover:bg-[#c9a962] hover:text-black">{ar ? <>اتصل <bdi dir="ltr">+971 50 566 7502</bdi></> : 'Call +971 50 566 7502'}</a>
            <a href={briefWhatsAppUrl} data-track="ads-whatsapp" target="_blank" rel="noopener noreferrer" className="rounded-sm bg-[#25d366] px-3 py-2 text-sm font-bold text-[#071b0e] hover:bg-[#50e080]">{t('WhatsApp instead', 'تواصل عبر واتساب')}</a>
          </div>
          <Link to="/portfolio/trevos-light-middle-east" className="mt-3 hidden md:flex items-center gap-3 text-xs md:text-sm text-[#d4d1cb]"><img loading="lazy" decoding="async" src="/images/stands/1-trevos-light-middle-east.webp" alt="Completed FANN TREVOS stand at Light Middle East 2023" width="120" height="68" className="hidden md:block h-16 w-28 object-cover"/><span>{t('Real FANN work: TREVOS, Light Middle East 2023', 'من أعمال FANN الفعلية: TREVOS، معرض لايت ميدل إيست 2023')}</span></Link>
        </div>
        <div id="brief" className="scroll-mt-28 rounded-sm border border-[#c9a962]/40 bg-[#222] p-4 shadow-2xl md:p-7">
          {sent ? <div role="status" className="py-10 text-center"><h2 ref={confirmationRef} tabIndex={-1} className="font-serif text-3xl text-[#e1c78d]">{t('Your request has been sent', 'تم إرسال طلبك')}</h2><p className="mt-4 text-[#d4d1cb]">{t('Thank you. FANN will contact you about your brief and 3 free stand designs within 24 hours.', 'شكراً لك. سيتواصل فريق FANN معك بشأن تفاصيل جناحك والتصاميم الثلاثة المجانية خلال 24 ساعة.')}</p></div> : <>
            <h2 className="font-serif text-2xl text-[#f5f2eb]">{t('Tell Us About Your Stand', 'أخبرنا عن جناحك')}</h2>
            {showGuide && <p className="mt-2 text-sm text-[#e1c78d]">{ar ? <>تم إدخال اسم المعرض مسبقاً: {showGuide.show}. يمكنك تعديله أدناه.</> : <>Your show is already filled in: {showGuide.show}. You can edit it below.</>}</p>}
            <p className="mt-2 text-sm text-[#d4d1cb]">{t('Name, phone and work email are required. Show, stand size, open sides and floor plan are optional. Get 3 free stand designs within 24 hours, then a quote for the design you choose.', 'الاسم ورقم الهاتف والبريد الإلكتروني للعمل مطلوبة. اسم المعرض ومساحة الجناح والواجهات المفتوحة والمخطط اختيارية. احصل على 3 تصاميم مجانية خلال 24 ساعة، ثم عرض سعر للتصميم الذي تختاره.')}</p>
            <form onSubmit={send} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:mt-5 [&>div:has(#heard-about-fann)]:col-span-full">
              {fields.map(({key,label,type='text',hint}) => <React.Fragment key={key}>
                <div className={['name', 'phone', 'email'].includes(key) ? 'col-span-full' : undefined}>
                  <label htmlFor={`quote-${key}`} className="block text-xs font-medium text-[#e4dfd7] md:text-sm">{label}{['name','phone','email'].includes(key) ? ' *' : ''}</label>
                  {key === 'phone'
                    ? <PhoneInput lang={ar ? "ar" : "en"} name="phone" id="quote-phone" required wrapperClassName="[&>div]:flex-col sm:[&>div]:flex-row" selectClassName={`${fieldClass} sm:w-36 sm:shrink-0`} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} onCountryChange={c => setForm(f => ({ ...f, phoneCountry: c }))} className={fieldClass} />
                    : <input id={`quote-${key}`} dir={ar && key === 'email' ? 'ltr' : undefined} onInvalid={ar ? e => e.currentTarget.setCustomValidity(key === 'email' ? 'يرجى إدخال بريد إلكتروني صحيح للعمل.' : 'يرجى إدخال الاسم.') : undefined} onInput={ar ? e => e.currentTarget.setCustomValidity('') : undefined} className={fieldClass} name={key} type={type} placeholder={hint} autoComplete={key === 'name' ? 'name' : key === 'email' ? 'email' : undefined} required={['name','phone','email'].includes(key)} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />}
                </div>
              </React.Fragment>)}
              <label htmlFor="quote-brief" className="col-span-full block text-xs font-medium text-[#e4dfd7] md:text-sm">{t('What do you need for your stand? (optional)', 'ما متطلبات جناحك؟ (اختياري)')}
                <textarea id="quote-brief" name="brief" rows={3} maxLength={1500} className={fieldClass} placeholder={t('Brand, products, displays, meeting area, storage, deadline…', 'العلامة التجارية، المنتجات، العرض، الاجتماعات، التخزين، الموعد…')} value={form.brief} onChange={e => setForm(f => ({ ...f, brief: e.target.value }))} />
              </label>
              <details className="col-span-full mt-2 border-t border-white/15 pt-3"><summary className="cursor-pointer py-2 text-sm text-[#e1c78d]">{t('Add open sides or floor plan (optional)', 'إضافة الواجهات المفتوحة أو المخطط (اختياري)')}</summary><div className="mt-3 space-y-4">              <label className="block text-xs font-medium text-[#e4dfd7] md:text-sm">{t('Open sides (optional)', 'الواجهات المفتوحة (اختياري)')}<select name="openSides" className={fieldClass} value={form.openSides} onChange={e => setForm({ ...form, openSides: e.target.value })}><option value="">{t("Select", "اختر")}</option>{openSideOptions.map(option => <option key={option.value} value={option.value}>{sideLabel(option.value)}</option>)}</select></label>
              <div className="col-span-2"><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{openSideOptions.map(option => <div key={option.value} className={`flex items-center gap-2 rounded border p-2 text-xs ${form.openSides === option.value ? 'border-[#c9a962] bg-[#171717]' : 'border-white/15'}`}><StandDiagram closed={option.closed}/><span>{sideLabel(option.value)}</span></div>)}</div><p className="mt-2 text-xs text-[#aaa49b]">{t('Not sure? Leave open sides blank. Solid white = closed wall. Dashed gold = open side. Front = bottom edge of each diagram.', 'إذا لم تكن متأكداً، اترك الواجهات المفتوحة فارغة. الخط الأبيض المتصل = جدار مغلق، والخط الذهبي المتقطع = واجهة مفتوحة. الأمام هو الحافة السفلية في كل مخطط.')}</p></div>
              <label className="block text-xs font-medium text-[#e4dfd7] md:text-sm">{t('Floor plan (optional)', 'مخطط الجناح (اختياري)')}<input className={fieldClass} ref={floorPlanRef} name="floorPlan" aria-describedby="quote-floor-plan-help" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif" onChange={e => { const file = e.target.files?.[0] || null; if (file && (file.size > 5 * 1024 * 1024 || !/\.(pdf|jpe?g|png|webp|gif)$/i.test(file.name))) { setFloorPlan(null); e.target.value = ''; setError(t('Please choose a PDF, JPG, PNG, WebP or GIF up to 5 MB.', 'يرجى اختيار ملف PDF أو JPG أو PNG أو WebP أو GIF بحجم لا يتجاوز 5 ميغابايت.')); return; } setError(''); setFloorPlan(file); }} /><span id="quote-floor-plan-help" className="mt-1 block text-xs text-[#aaa49b]">{t('PDF, JPG, PNG, WebP or GIF, up to 5 MB. Stored privately; FANN receives a download link valid for 30 days.', 'PDF أو JPG أو PNG أو WebP أو GIF بحجم لا يتجاوز 5 ميغابايت. يُحفظ الملف بشكل خاص؛ وتتلقى FANN رابط تنزيل صالحاً لمدة 30 يوماً.')}</span></label>
{floorPlan && <button type="button" className="text-sm text-[#e1c78d] underline" onClick={() => { setFloorPlan(null); if (floorPlanRef.current) floorPlanRef.current.value = ''; setError(''); }}>{t('Remove optional floor plan', 'إزالة المخطط الاختياري')}</button>}
</div></details>
              <div className="col-span-full"><HeardAboutField lang={ar ? "ar" : "en"} value={form.heardAbout} onChange={(heardAbout, heardAboutOther) => setForm(f => ({ ...f, heardAbout, heardAboutOther }))} inputClass={fieldClass} /></div>
              <div className="col-span-full"><button disabled={busy} type="submit" className="mt-2 w-full rounded-sm bg-[#c9a962] px-5 py-4 font-bold text-black hover:bg-[#dfc488] disabled:opacity-60">{busy ? t('Sending...', 'جارٍ الإرسال...') : t('Request My 3 Free Designs', 'اطلب تصاميمي الثلاثة المجانية')}</button>
              {error && <p id="quote-form-error" role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
              <p className="mt-3 text-sm leading-relaxed text-[#d4d1cb]">{t("If you cannot use the form,", "إذا تعذر استخدام النموذج،")} <a href={briefWhatsAppUrl} className="font-semibold text-[#e1c78d] underline underline-offset-4">{t("send your brief on WhatsApp", "أرسل تفاصيل جناحك عبر واتساب")}</a> {t("or", "أو")} <a href="tel:+971505667502" className="font-semibold text-[#e1c78d] underline underline-offset-4">{ar ? <>اتصل <bdi dir="ltr">+971 50 566 7502</bdi></> : "call +971 50 566 7502"}</a>.</p>
              <p className="mt-3 text-xs leading-relaxed text-[#aaa49b]">{t("Your details go to FANN for this request.", "تُرسل بياناتك إلى FANN لهذا الطلب.")} <Link to="/privacy-policy" className="underline">{t("Privacy policy", "سياسة الخصوصية")}</Link>.</p></div>
            </form>
          </>}
        </div>
      </div>
    </section>
    <section className="bg-[#1b1b1b] px-5 py-14 text-[#f5f2eb]"><div className="mx-auto max-w-6xl"><div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#c9a962]">Built by FANN</p><h2 className="mt-2 font-serif text-3xl">Selected work</h2></div><Link to="/portfolio" className="text-sm text-[#e1c78d] underline">Explore the portfolio</Link></div><div className="grid gap-5 sm:grid-cols-3">{photos.map(photo => <Link key={photo.src} to={photo.link} className="group block"><img loading="lazy" decoding="async" src={photo.src} alt={photo.alt} width="816" height="464" className="aspect-[4/3] w-full object-cover"/><span className="mt-3 block font-medium text-[#e4dfd7] group-hover:text-[#e1c78d]">{photo.title}</span></Link>)}</div><p className="mt-6 text-xs text-[#aaa49b]">Project photography from FANN's portfolio. Examples of completed work, not a preview of your stand.</p></div></section>
    <section id="buyer-questions" className="bg-[#191919] px-5 py-12 text-[#f5f2eb]"><div className="mx-auto max-w-6xl"><h2 className="font-serif text-3xl">Exhibition stand buyer Q&amp;A</h2><h3 className="mt-6 text-xl font-semibold">How much does an exhibition stand cost in Dubai?</h3><p className="mt-3 max-w-3xl leading-relaxed text-[#d4d1cb]">It depends on stand size, design complexity, materials and what is included, such as graphics, AV, furniture and venue services. Share your stand size and show so we can prepare an itemised proposal. Compare itemised proposals across builders, not only headline prices.</p><h3 className="mt-6 text-xl font-semibold">Custom stand or modular system - how do we choose?</h3><p className="mt-3 max-w-3xl leading-relaxed text-[#d4d1cb]">Compare both against the same product dimensions, meeting and storage needs, finish expectations, transport and future show allocations. Ask which parts can be reused and what storage or replacement graphics would require before choosing. If a reusable approach fits better, modular exhibition systems can be discussed.</p><Link to="/services/modular-exhibition-systems-dubai" className="mt-4 inline-block font-semibold text-[#e1c78d] underline underline-offset-4">Explore modular exhibition systems</Link><br /><h3 className="mt-6 text-xl font-semibold">What is included in a FANN stand quotation?</h3><p className="mt-3 max-w-3xl leading-relaxed text-[#d4d1cb]">The quotation identifies what is included, what is excluded and who supplies each item. Check materials, graphics, logistics, venue submissions and changes after design approval line by line. If an item is unresolved, ask for it to be confirmed rather than assuming it is included.</p><h3 className="mt-6 text-xl font-semibold">How long does it take to build an exhibition stand?</h3><p className="mt-3 max-w-3xl leading-relaxed text-[#d4d1cb]">It depends on the design, materials and show schedule. We plan the build and installation against your show deadline rather than assuming every venue has the same access or approval process. Build timing is confirmed after drawings and materials are reviewed; the free design offer is a separate step, not a promised build duration.</p><a href="#brief" className="mt-5 inline-block font-semibold text-[#e1c78d] underline underline-offset-4">Send your stand brief</a></div></section>
    <section id="design-and-brief-questions" className="bg-[#191919] px-5 pb-12 text-[#f5f2eb]"><div className="mx-auto max-w-6xl"><h2 className="font-serif text-3xl">Design and brief questions</h2><div className="mt-6 grid gap-6 md:grid-cols-2"><article id="brand-materials" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">Can you work from our brand guidelines and existing materials?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">Yes. A custom stand is planned around your stand allocation, brand materials and venue requirements. Share your brand guidelines and the materials you want to use with your brief, so they can be considered in the design.</p></article><article id="design-feedback" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">Can you revise a design after we review it?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">Yes. Designs are developed with your feedback before quotation. Tell us what you want to change when you review a design. Any change to the agreed scope, price or schedule needs to be confirmed before work proceeds.</p></article><article id="venue-submissions" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">Do you handle venue approvals and submissions?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">FANN coordinates venue submissions as part of the agreed stand-build scope. The proposal identifies submission responsibility and the drawing-approval sequence. Requirements depend on the venue and project; coordinating a submission is not a guarantee of approval.</p></article><article id="start-brief" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">How do we start an exhibition stand project?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">Send your show and stand size using the form, <a href="https://wa.me/971505667502" className="font-semibold text-[#e1c78d] underline underline-offset-4">on WhatsApp</a> or by calling <a href="tel:+971505667502" className="font-semibold text-[#e1c78d] underline underline-offset-4">+971 50 566 7502</a>. The form on this page requires your name, phone and work email; show, stand size, open sides and floor plan are optional. Share the details you have, and FANN will contact you about your brief and the 3 free stand designs within 24 hours.</p></article><article id="equipment-details" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">What do you need to know about our equipment?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">Send each item's dimensions, weight and quantity. Tell us what needs to run during the show, including its power or other connections. Also say whether it sits on the floor, on a counter or on a display stand.</p></article><article id="furniture-and-screens" className="scroll-mt-28 rounded-sm border border-white/15 p-5"><h3 className="text-xl font-semibold">Should we include furniture and screens in the brief?</h3><p className="mt-3 leading-relaxed text-[#d4d1cb]">Yes. Give us the seating numbers, meeting tables, screen sizes and storage you need. Your quote should say which items are included and which you are bringing. Do not rely on the render alone.</p></article></div><a href="#brief" className="mt-6 inline-block font-semibold text-[#e1c78d] underline underline-offset-4">Send your stand brief</a></div></section>
    <section className="bg-[#111] px-5 py-14 text-[#f5f2eb]"><div className="mx-auto max-w-6xl"><h2 className="font-serif text-3xl">Exhibition stand builders: one team, from brief to build</h2><p className="mt-4 max-w-2xl text-[#d4d1cb]">3D concept, detailed quote, fabrication and on-site installation. We coordinate venue and authority submissions as part of the build.</p><a href="#brief" className="mt-6 inline-block rounded-sm bg-[#c9a962] px-6 py-3 font-bold text-black">Tell us about your stand</a></div></section>
    </div>
  </>;
}
