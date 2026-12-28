
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AnimatedPage from '../components/AnimatedPage';
import SEO from '../components/SEO';
import { submitLead } from '../lib/submitLead';
import { validateLeadPhone, isWorkEmail, WORK_EMAIL_ERROR } from '../lib/leadValidation';
import PhoneInput from '../components/PhoneInput';
import HeardAboutField from '../components/HeardAboutField';
import AttributionFields from '../components/AttributionFields';
import { Mail, Phone, MapPin, Loader2, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';


const WhatsAppIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zM12.04 20.12c-1.48 0-2.91-.4-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31c-.82-1.28-1.26-2.79-1.26-4.38 0-4.54 3.7-8.23 8.24-8.23 2.22 0 4.29.86 5.82 2.39S20.27 9.82 20.27 12s-3.7 8.12-8.23 8.12zm4.24-6.01c-.23-.12-1.36-.67-1.57-.75-.21-.08-.36-.12-.52.12-.15.23-.59.75-.73.9-.13.15-.27.17-.5.05-.23-.12-1-.36-1.89-1.17-.7-.64-1.17-1.44-1.31-1.68-.13-.23 0-.36.11-.47.11-.11.23-.27.35-.41.12-.13.16-.23.25-.38.08-.15.04-.28-.02-.4-.06-.12-.52-1.25-.71-1.71-.19-.46-.39-.4-.52-.41-.13 0-.28-.02-.43-.02-.15 0-.4.06-.61.3-.21.24-.81.79-.81 1.94s.83 2.25.94 2.4c.12.15 1.64 2.5 4 3.48.58.24 1.03.38 1.38.48.5.15.94.13 1.3.08.4-.06 1.36-.56 1.55-1.1.19-.54.19-1 .13-1.1-.06-.11-.22-.18-.46-.3z"/>
    </svg>
);

const revealContactCard = {
  hidden: { y: 12, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 40, duration: 0.8 } },
} as const;

const projectBriefs = {
  'Exhibition stand': 'Include the exhibition name, city or venue, dates, stand size and hall or stand number if assigned.',
  'Agency stand fabrication': 'Share the show, venue, opening date, stand dimensions and open sides, drawing revision or BOQ, finishes, local build scope and quote deadline. Do not include confidential files before sharing terms are agreed.',
  'Event production': 'Include the event date, venue or city, expected audience and the structures or setup you need.',
  'Commercial fit-out': 'Include the location, type and approximate size of the space, the work needed and your target handover date.',
} as const;

const fitOutBriefFragment = '#commercial-fit-out-brief';
const generalBriefFragment = '#project-brief';
const eventBriefFragment = '#event-production-brief';
const agencyBriefFragment = '#agency-fabrication-brief';

const ContactPage: React.FC = () => {
  const { hash } = useLocation();
  const [projectType, setProjectType] = useState<keyof typeof projectBriefs | ''>(() =>
    hash === fitOutBriefFragment ? 'Commercial fit-out' : hash === eventBriefFragment ? 'Event production' : hash === agencyBriefFragment ? 'Agency stand fabrication' : ''
  );

  useEffect(() => {
    if (hash === fitOutBriefFragment || hash === generalBriefFragment || hash === eventBriefFragment || hash === agencyBriefFragment) {
      if (hash === fitOutBriefFragment) setProjectType('Commercial fit-out');
      if (hash === eventBriefFragment) setProjectType('Event production');
      if (hash === agencyBriefFragment) setProjectType('Agency stand fabrication');
      const heading = document.getElementById('commercial-fit-out-brief');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start' });
    }
  }, [hash]);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const confirmationRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = confirmationRef.current;
    if (!isSent || !heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [isSent]);
  const [error, setError] = useState<string | null>(null);

  const enquiryFieldClass = 'w-full rounded-md border border-[#777] bg-fann-charcoal px-4 py-3 text-base text-fann-grey placeholder:text-fann-grey-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string;
    const message = formData.get('message') as string;

    const phoneError = validateLeadPhone(phone, (formData.get('phoneCountry') as string) || 'AE');
    if (phoneError) { setError(phoneError); setIsSending(false); return; }
    if (!isWorkEmail(email)) { setError(WORK_EMAIL_ERROR); setIsSending(false); return; }

    try {
        await submitLead({ formType: 'Contact form', name, email, phone: (formData.get('phone') as string) || '', phoneCountry: (formData.get('phoneCountry') as string) || 'AE', message, details: { ...(projectType ? { 'Project type': projectType } : {}), heardAbout: formData.get('heardAbout') || '', heardAboutOther: formData.get('heardAbout') === 'Other' ? formData.get('heardAboutOther') || '' : '' }, website: (formData.get('website') as string) || '' });
        setIsSent(true);
    } catch (err: any) {
        setError(err.message);
    } finally {
        setIsSending(false);
    }
};

  return (
    <AnimatedPage>
      <SEO
        title="Contact FANN | Get a Quote for Your Project"
        description="Send FANN your exhibition stand, event production or commercial fit-out brief. See what to include so we can understand your UAE project."
      />
      <div className="min-h-screen bg-fann-charcoal pt-32 pb-20 text-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-6xl font-serif font-bold text-fann-gold mb-4">Contact Us</h1>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">Send your exhibition stand, event production or commercial fit-out brief. If you are still planning, share what you know so far.</p>
            {hash !== fitOutBriefFragment && hash !== generalBriefFragment && hash !== eventBriefFragment && hash !== agencyBriefFragment && (
              <div className="mt-6 flex flex-col sm:flex-row justify-center items-stretch sm:items-center gap-3 max-w-md sm:max-w-none mx-auto">
                <Link to="/exhibition-stand-quote" className="inline-flex min-h-12 items-center justify-center rounded-full bg-fann-gold px-6 py-3 font-bold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Exhibiting? Get 3 Free Stand Designs</Link>
                <Link to="/contact#project-brief" className="inline-flex min-h-12 items-center justify-center rounded-full border border-fann-gold px-6 py-3 font-bold text-fann-gold hover:bg-fann-gold hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Send your event or fit-out brief</Link>
              </div>
            )}
          </div>
          
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">
            <motion.div 
              className="bg-fann-charcoal-light border border-white/10 p-8 rounded-lg"
              variants={revealContactCard}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
                <h2 className="text-3xl font-serif text-white mb-8" style={{ fontWeight: 600}}>Get in Touch</h2>
                <div className="space-y-6">
                    <div className="flex items-center space-x-4">
                        <Phone className="text-fann-gold flex-shrink-0" size={24} />
                        <a href="tel:+971505667502" className="text-lg text-gray-300 hover:text-white transition-colors">+971 50 566 7502</a>
                    </div>
                     <div className="flex items-center space-x-4">
                        <WhatsAppIcon className="text-fann-gold flex-shrink-0" />
                        <a href="https://wa.me/971505667502" target="_blank" rel="noopener noreferrer" className="text-lg text-gray-300 hover:text-white transition-colors">Chat on WhatsApp</a>
                    </div>
                    <div className="flex items-center space-x-4">
                        <Mail className="text-fann-gold flex-shrink-0" size={24} />
                        <a href="mailto:sales@fann.ae" className="text-lg text-gray-300 hover:text-white transition-colors">sales@fann.ae</a>
                    </div>
                     <div className="flex items-start space-x-4 pt-4 mt-4 border-t border-white/10">
                        <MapPin className="text-fann-gold mt-1 flex-shrink-0" size={24} />
                        <div>
                            <h3 className="text-lg font-bold text-white">Office Address</h3>
                            <p className="text-lg text-gray-400">Office No. 508, Dusseldorf Business Center, <br/>Al Barsha, Dubai, UAE</p>
                        </div>
                    </div>
                     <div className="flex items-start space-x-4 pt-4 mt-4 border-t border-white/10">
                        <MapPin className="text-fann-gold mt-1 flex-shrink-0" size={24} />
                         <div>
                            <h3 className="text-lg font-bold text-white">Warehouse Address</h3>
                            <p className="text-lg text-gray-400">Warehouse No. 10, Um Dera, <br/>Umm Al Quwain, UAE</p>
                        </div>
                    </div>
                </div>
            </motion.div>

            <motion.div 
              className="bg-fann-charcoal-light border border-white/10 p-8 rounded-lg"
              variants={revealContactCard}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
                
                {isSent ? (
                     <div role="status" className="flex flex-col items-center justify-center h-full text-center py-12">
                        <CheckCircle className="w-16 h-16 text-fann-gold mx-auto mb-4" />
                        <h2 ref={confirmationRef} tabIndex={-1} className="text-3xl font-serif text-white mb-4">Message Sent!</h2>
                        <p className="text-gray-400">Thank you for reaching out. We will get back to you shortly.</p>
                    </div>
                ) : (
                    <>
                        <span id="project-brief" className="block scroll-mt-28" aria-hidden="true" />
                        <span id="event-production-brief" className="block scroll-mt-28" aria-hidden="true" />
                        <span id="agency-fabrication-brief" className="block scroll-mt-28" aria-hidden="true" />
                        <h2 id="commercial-fit-out-brief" tabIndex={-1} className="text-3xl font-serif text-white mb-8 scroll-mt-28" style={{ fontWeight: 600}}>Send a Message</h2>
                        <form onSubmit={handleSubmit} onInput={() => setError(null)} className="space-y-5 [&_button[type=submit]]:scroll-mb-24">
                           <AttributionFields />
                           <p className="text-sm text-fann-grey-muted">Fields marked with * are required.</p>
                           <div>
                               <label htmlFor="contact-name" className="mb-2 block text-sm font-medium">Your name *</label>
                               <input id="contact-name" type="text" name="name" autoComplete="name" required className={enquiryFieldClass} />
                           </div>
                           <div>
                               <label htmlFor="contact-email" className="mb-2 block text-sm font-medium">Work email *</label>
                               <input id="contact-email" type="email" name="email" autoComplete="email" placeholder="you@company.com" required className={enquiryFieldClass} />
                           </div>
                           <div>
                               <label htmlFor="contact-phone" className="mb-2 block text-sm font-medium">Phone number *</label>
                               <PhoneInput name="phone" id="contact-phone" required wrapperClassName="[&>div]:flex-col sm:[&>div]:flex-row" selectClassName={`${enquiryFieldClass} sm:w-52 sm:shrink-0`} className={enquiryFieldClass} />
                           </div>
                           <div className="space-y-2 text-sm">
                               <label htmlFor="contact-project-type" className="block font-medium">Project type <span className="text-gray-400">(optional)</span></label>
                               <select id="contact-project-type" name="projectType" value={projectType} onChange={(event) => setProjectType(event.target.value as keyof typeof projectBriefs | '')} className={enquiryFieldClass}>
                                   <option value="">Select a project type</option>
                                   {Object.keys(projectBriefs).map((type) => <option key={type} value={type}>{type}</option>)}
                               </select>
                               <p id="contact-brief-help" className="text-gray-300" aria-live="polite">{projectType ? projectBriefs[projectType] : 'Tell us where the project is, what you need and when you need it.'}</p>
                               <p className="text-gray-300">Have a drawing, floor plan or BOQ? This form accepts text only. {projectType === 'Agency stand fabrication' ? 'First agree sharing terms for confidential material.' : <>You can send non-confidential files separately to <a className="text-fann-gold underline underline-offset-4" href={projectType === 'Commercial fit-out' ? 'mailto:business@fann.ae?subject=Commercial%20fit-out%20brief' : 'mailto:sales@fann.ae?subject=Project%20brief'}>{projectType === 'Commercial fit-out' ? 'business@fann.ae' : 'sales@fann.ae'}</a>. Include your company and project name so we can match the files to your message.</>}</p>
                           </div>
                           <HeardAboutField inputClass={`mt-2 ${enquiryFieldClass}`} />
                           <div>
                               <label htmlFor="contact-message" className="mb-2 block text-sm font-medium">Project brief *</label>
                               <textarea id="contact-message" name="message" aria-describedby="contact-brief-help" rows={5} required className={enquiryFieldClass}></textarea>
                           </div>
                            {error && <div className="rounded-md border border-red-400/40 p-3 space-y-2">
                                <p role="alert" className="text-sm font-medium text-red-300">{error}</p>
                                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                                    <a href="https://wa.me/971505667502" target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold">Contact us on WhatsApp</a>
                                    <a href="tel:+971505667502" className="text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold">Call FANN</a>
                                </div>
                            </div>}
                           <div>
                               <motion.button 
                                whileHover={{ scale: 1.05, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                type="submit" 
                                disabled={isSending}
                                className="w-full bg-fann-gold text-black font-bold py-3 px-6 rounded-full flex items-center justify-center gap-2 disabled:opacity-70"
                                >
                                   {isSending ? <><Loader2 aria-hidden="true" className="animate-spin" /> Sending…</> : 'Send Message'}
                                </motion.button>
                           </div>
                        </form>
                    </>
                )}
            </motion.div>
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
};

export default ContactPage;
