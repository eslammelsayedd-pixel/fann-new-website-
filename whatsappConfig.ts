
export const WHATSAPP_PHONE = '971505667502';

export const MESSAGES = {
  homepage: "Hi FANN! I need an exhibition stand for an upcoming exhibition. Can you send me a quote?",
  portfolio: "Hi FANN! I saw your portfolio. Can you quote me for a similar stand or event build?",
  services: "Hi FANN! I have questions about modular vs custom exhibition stands. Which is better for my budget?",
  contact: "Hi FANN! I'd like to schedule a visit to your production facility this week. When are you available?",
  fitout: "Hi FANN! I'd like to discuss a fit-out or renovation project. Can you help me prepare a quote?",
  events: "Hi FANN! I'd like to discuss an event setup or production project. Can you help me prepare a quote?",
  fabrication: "Hi FANN! We'd like a UAE fabrication quote for an existing exhibition stand design. Can we share our brief and drawings?",
  exit_intent: "Hi FANN! I'd like 3 free stand designs within 24 hours for my exhibition stand.",
  default: "Hi FANN! I'm interested in your exhibition stand services in Dubai."
};

export const UTM_CONFIG = {
  medium: 'chat',
  campaign_prefix: 'whatsapp_',
};

export const getPageContext = (pathname: string) => {
  if (pathname === '/' || pathname === '') {
    return { type: 'homepage', message: MESSAGES.homepage, source: 'homepage' };
  }
  const page = pathname.replace(/\/$/, '');
  if (['/fit-out-dubai','/fit-out-company-dubai','/interior-fit-out-dubai','/commercial-fit-out-dubai','/restaurant-fit-out-dubai','/clinic-fit-out-dubai','/medical-centre-fit-out-dubai','/villa-renovation-dubai','/services/interior-fitout-exhibition-spaces-dubai'].includes(page)) {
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
  if (pathname.includes('services')) {
    return { type: 'services', message: MESSAGES.services, source: 'services' };
  }
  if (pathname.includes('contact')) {
    return { type: 'contact', message: MESSAGES.contact, source: 'contact' };
  }
  return { type: 'general', message: MESSAGES.default, source: 'general' };
};
