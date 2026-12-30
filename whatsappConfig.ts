import { projects } from './constants';

export const WHATSAPP_PHONE = '971505667502';

export const MESSAGES = {
  homepage: "Hi FANN! I have an exhibition, event or fit-out project in the UAE. Can we discuss the brief?",
  portfolio: "Hi FANN! I saw your portfolio. Can we discuss a similar exhibition, event or fit-out project?",
  services: "Hi FANN! I'd like to discuss which of your exhibition, event or fit-out services fits my project.",
  contact: "Hi FANN! I'd like to discuss a project brief with your team.",
  fitout: "Hi FANN! I'd like to discuss a fit-out or renovation project. Can you help me prepare a quote?",
  events: "Hi FANN! I'd like to discuss an event setup or production project. Can you help me prepare a quote?",
  fabrication: "Hi FANN! We'd like a UAE fabrication quote for an existing exhibition stand design. Can we share our brief and drawings?",
  exit_intent: "Hi FANN! I'd like 3 free stand designs within 24 hours for my exhibition stand.",
  abuDhabiExhibition: "Hi FANN! I'd like to discuss an exhibition stand in Abu Dhabi. Can we share the show, stand size and brief?",
  abuDhabiExhibitionAr: "مرحباً FANN، أود مناقشة تصميم وتنفيذ جناح معرض في أبوظبي. هل يمكنني مشاركة اسم المعرض ومساحة الجناح وتفاصيله؟",
  default: "Hi FANN! I'm interested in your exhibition stand services in Dubai."
};

export const UTM_CONFIG = {
  medium: 'chat',
  campaign_prefix: 'whatsapp_',
};

export const getPageContext = (pathname: string, hash = '') => {
  if (pathname === '/' || pathname === '') {
    return { type: 'homepage', message: MESSAGES.homepage, source: 'homepage' };
  }
  const page = pathname.replace(/\/$/, '');
  if (['/exhibition-stands-abu-dhabi','/exhibition-stand-design-abu-dhabi','/adnec-exhibition-stand-design-abu-dhabi','/adipec-exhibition-stand-design-abu-dhabi','/abu-dhabi-sustainability-week-stand-design','/idex-exhibition-stand-design-abu-dhabi','/ataya-exhibition-stand-design-abu-dhabi','/navdex-exhibition-stand-design-abu-dhabi','/iaapa-expo-middle-east-exhibition-stand-builder-abu-dhabi','/wfes-future-energy-summit-stand-design-abu-dhabi'].includes(page)) { return { type:'general', message:MESSAGES.abuDhabiExhibition, source:'general' }; }
  if (page === '/ar/exhibition-stands-abu-dhabi') { return {type:'general', message:MESSAGES.abuDhabiExhibitionAr, source:'general'}; }
  if (page.startsWith('/portfolio/fit-out/') || (page === '/contact' && hash === '#commercial-fit-out-brief')) {
    return { type: 'fitout', message: MESSAGES.fitout, source: 'fitout' };
  }
  if (page === '/contact' && hash === '#event-production-brief') {
    return { type: 'events', message: MESSAGES.events, source: 'events' };
  }
  if (page === '/contact' && hash === '#agency-fabrication-brief') {
    return { type: 'fabrication', message: MESSAGES.fabrication, source: 'fabrication' };
  }
  if (page.startsWith('/portfolio/')) {
    const slug = page.slice('/portfolio/'.length);
    const project = projects.find(p => p.slug === slug || String(p.id) === slug);
    if (project?.category === 'event') return { type: 'events', message: MESSAGES.events, source: 'events' };
    if (project?.category === 'interior') return { type: 'fitout', message: MESSAGES.fitout, source: 'fitout' };
    // Keep the existing exhibition portfolio attribution, without suggesting event or fit-out services for a stand reference.
    if (project?.category === 'exhibition') return { type: 'portfolio', message: MESSAGES.default, source: 'portfolio' };
  }
  if (['/fit-out-dubai','/fit-out-company-dubai','/interior-fit-out-dubai','/commercial-fit-out-dubai','/restaurant-fit-out-dubai','/clinic-fit-out-dubai','/medical-centre-fit-out-dubai','/villa-renovation-dubai','/services/interior-fitout-exhibition-spaces-dubai','/services/commercial-interior-fit-out-dubai'].includes(page)) {
    return { type: 'fitout', message: MESSAGES.fitout, source: 'fitout' };
  }
  if (page === '/event-setup-dubai') {
    return { type: 'events', message: MESSAGES.events, source: 'events' };
  }
  if (page === '/services/exhibition-stand-fabrication-dubai') {
    return { type: 'fabrication', message: MESSAGES.fabrication, source: 'fabrication' };
  }
  if (pathname.includes('portfolio')) {
    return { type: 'portfolio', message: MESSAGES.portfolio, source: 'portfolio' };
  }
  if (['/services/custom-exhibition-stands-dubai','/services/modular-exhibition-systems-dubai','/services/turnkey-exhibition-services-uae'].includes(page)) {
    return { type: 'services', message: MESSAGES.default, source: 'services' };
  }
  if (pathname.includes('services')) {
    return { type: 'services', message: MESSAGES.services, source: 'services' };
  }
  if (pathname.includes('contact')) {
    return { type: 'contact', message: MESSAGES.contact, source: 'contact' };
  }
  return { type: 'general', message: MESSAGES.default, source: 'general' };
};
