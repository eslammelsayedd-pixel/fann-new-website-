import { quotePathForShowGuide } from './showGuideQuote.js';
const exhibition = [
 'Confirmed event, venue and build dates',
 'Stand allocation: frontage, depth, open sides and maximum height',
 'Floor plan or organiser specifications (if available)',
 'Products, reception, meetings, storage and technical requirements',
 'Brand assets and preferred style or reference images',
 'Budget range, approval milestones and installation/dismantling scope',
];
const fitout = [
 'Site address, intended business use and approximate floor area',
 'Current condition, floor plan, drawings or BOQ (if available)',
 'Rooms and finishes, joinery, equipment and MEP interfaces',
 'Landlord, authority, access and occupied-site constraints',
 'Target opening or handover date and approved budget range',
 'Decision-maker and items supplied by you or other contractors',
];
const event = [
 'Event date, venue and available build/strike windows',
 'Audience size, room layout and guest arrival routes',
 'Stage, branded structures, display areas and furniture needed',
 'AV, electrical, rigging and venue restrictions to confirm',
 'Branding, visual references and on-site operating requirements',
 'Budget, scope exclusions and the approval deadline',
];
export const READINESS_PAGES = Object.freeze({
 '/exhibition-stand-builders-dubai': {kind:'exhibition', title:'Is your exhibition stand brief ready?', items:exhibition},
 '/exhibition-stands-abu-dhabi': {kind:'exhibition', title:'Is your Abu Dhabi exhibition stand brief ready?', items:exhibition},
 '/intersec-exhibition-stand-design-dubai': {kind:'exhibition', title:'Is your Intersec stand brief ready?', items:exhibition},
 '/whx-dubai-health-expo-stand-design': {kind:'exhibition', title:'Is your WHX Dubai stand brief ready?', items:exhibition},
 '/idex-exhibition-stand-design-abu-dhabi': {kind:'exhibition', title:'Is your IDEX stand brief ready?', items:exhibition},
 '/arabplast-exhibition-stand-design-dubai': {kind:'exhibition', title:'Is your ArabPlast machinery and stand brief ready?', items:[
  'Hall, stand number, width, depth, open sides and booking type',
  'Machine or product list, dimensions, weights and delivery clearances',
  'Live demonstration needs: electrical load, compressed air, water or extraction as applicable',
  'Venue floor loading, equipment access, rigging and service positions to confirm',
  'Brand assets, samples, meeting space, reception and lockable storage requirements',
  'Applicable organiser forms, design/approval dates, budget and build/dismantling responsibilities',
 ]},
 '/fit-out-company-dubai': {kind:'fitout', title:'Is your commercial fit-out brief ready?', items:fitout},
 '/event-setup-dubai': {kind:'event', title:'Is your event build brief ready?', items:event},
});
export const READINESS_NOTE='This is a brief-preparation checklist, not a venue or technical approval. Missing details are fine: FANN can review what you have.';
export const READINESS_CTA='Send the brief you have';
export function readinessPath(path) {
  const d=READINESS_PAGES[path]; if (!d) return null;
  if(d.kind==='fitout')return '/contact#commercial-fit-out-brief';
  if(d.kind==='event')return '#project-enquiry';
  return quotePathForShowGuide(path,'/exhibition-stand-quote');
}
