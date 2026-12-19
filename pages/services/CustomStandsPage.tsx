import buyerFaqs from '../../data/buyerScopeFaqs.json';
import standPlanning from '../../data/customStandPlanning.json';
import React, { useEffect } from 'react';
import { ORGANIZATION_SCHEMA_ID, setStandPageOrganizationEmail } from '../../utils/fannOrganizationContact.js';
import AnimatedPage from '../../components/AnimatedPage';
import SEO from '../../components/SEO';
import ServicePageLayout from '../../components/ServicePageLayout';
import FaqAccordion from '../../components/FaqAccordion';
import { Link } from 'react-router-dom';

const pageTitle = 'Custom Exhibition Stands Dubai';
const heroImage = '/images/stands/1-trevos-light-middle-east.webp';
const breadcrumbs = [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: pageTitle, path: '/services/custom-exhibition-stands-dubai' }
];

const standPhotos = [
  { file: '1-trevos-light-middle-east', name: 'TREVOS', event: 'Light Middle East', place: 'Dubai', year: '2023' },
  { file: '2-bayara-gulfood', name: 'Bayara', event: 'Gulfood', place: 'Dubai', year: '2020' },
  { file: '3-awazel-big-5', name: 'Awazel', event: 'The Big 5', place: 'Dubai', year: '2012' },
  { file: '4-saudi-ceramics-big-5', name: 'Saudi Ceramics', event: 'The Big 5', place: 'Dubai', year: '2019' },
  { file: '5-apollo-tyres-automechanika', name: 'Apollo Tyres', event: 'Automechanika', place: 'Dubai', year: '2016' },
  { file: '6-geven-aircraft-interiors', name: 'Geven', event: 'Aircraft Interiors Middle East', place: 'Dubai', year: '2025' },
  { file: '7-dubai-properties-cityscape', name: 'Dubai Properties Group', event: 'Cityscape', place: 'Dubai' },
  { file: '8-india-pavilion-gulfood', name: 'India Pavilion', event: 'Gulfood', place: 'Dubai' },
  { file: '9-abbott-arab-health', name: 'Abbott', event: 'Arab Health', place: 'Dubai' }
];

const faqs = buyerFaqs['/services/custom-exhibition-stands-dubai'];

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      serviceType: 'Custom Exhibition Stand Design and Build',
      name: pageTitle,
      description: 'FANN designs, fabricates and installs custom exhibition stands in Dubai, with scope planned around the show brief and venue requirements.',
      provider: { '@type': 'Organization', name: 'FANN' },
      areaServed: { '@type': 'City', name: 'Dubai' }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem', position: index + 1, name: crumb.name, item: `https://fann.ae${crumb.path}`
      }))
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question', name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer }
      }))
    }
  ]
};

const CustomStandsPage: React.FC = () => {
  useEffect(() => {
    const organization = document.getElementById(ORGANIZATION_SCHEMA_ID);
    if (!organization?.textContent) return;
    organization.textContent = setStandPageOrganizationEmail(organization.textContent, false);
    return () => {
      if (organization.textContent) organization.textContent = setStandPageOrganizationEmail(organization.textContent, true);
    };
  }, []);
  return (
  <AnimatedPage>
    <SEO
      title="Exhibition Stand Builder & Contractor Dubai | FANN"
      description="Looking for an exhibition stand builder in Dubai? FANN designs, fabricates and installs custom stands. See documented builds and send your show, stand size and deadline."
      schema={schema}
    />
    <ServicePageLayout
      heroImage={heroImage}
      heroAltText="TREVOS exhibition stand at Light Middle East, Dubai (2023), from FANN's supplied project archive"
      pageTitle="Exhibition Stand Builder & Contractor in Dubai"
      pageDescription="FANN designs, fabricates and installs custom exhibition stands for Dubai shows. The layout and build scope are agreed around your stand allocation, venue requirements and opening date."
      heroAction={{ label: "Share your show brief", path: "/exhibition-stand-quote" }}
      breadcrumbs={breadcrumbs}
    >
      <section aria-labelledby="dubai-stand-answer" className="not-prose my-10 rounded-xl border border-fann-gold/30 bg-fann-charcoal-light p-6 sm:p-8">
        <h2 id="dubai-stand-answer" className="font-serif text-2xl sm:text-3xl text-white mb-4">Exhibition stands in Dubai: design, build and installation</h2>
        <p className="text-gray-300 leading-relaxed">FANN is an exhibition stand contractor in Dubai, with a Dubai office and an in-house workshop in Umm Al Quwain. We design, fabricate and install stands around your show, floor plan and opening date. The quote sets out the agreed materials, graphics, venue submissions, installation and any dismantling, rather than assuming every project includes the same scope.</p>
        <p className="text-gray-300 leading-relaxed mt-4">See documented Dubai stands: <Link to="/portfolio/trevos-light-middle-east" className="text-fann-gold underline underline-offset-4">TREVOS at Light Middle East (2023)</Link>, <Link to="/portfolio/bayara-gulfood" className="text-fann-gold underline underline-offset-4">Bayara at Gulfood (2020)</Link> and <Link to="/portfolio/geven-aircraft-interiors" className="text-fann-gold underline underline-offset-4">Geven at Aircraft Interiors Middle East (2025)</Link>.</p>
        <p className="text-gray-300 leading-relaxed mt-4">For a stand proposal, send the show and venue, stand dimensions, number of open sides, floor plan, deadline and what the stand needs to do. <Link to="/exhibition-stand-quote" className="text-fann-gold underline underline-offset-4">Share your stand brief and optional floor plan</Link>.</p>
      </section>
      <h2>Built around the show brief</h2>
      <p>A custom stand starts with the space you have and the work it needs to do: product display, visitor flow, meetings or a demonstration area. FANN develops the design and build scope around your stand allocation, brand materials and venue requirements. If a reusable approach is a better fit, we can also discuss <Link to="/services/modular-exhibition-systems-dubai">modular exhibition systems</Link>.</p>
      <p>Our Dubai office coordinates the project; fabrication is supported by our workshop in Umm Al Quwain. We plan the build and installation against your show deadline rather than assuming every venue has the same access or approval process.</p>

      <p>If you know your booked venue, use the <Link to="/dwtc-exhibition-stand-design-dubai">Dubai World Trade Centre stand planning guide</Link> or the <Link to="/dec-expo-city-exhibition-stand-design-dubai">Dubai Exhibition Centre, Expo City stand planning guide</Link>. Use your exhibitor manual for show-specific deadlines and access.</p>

      <section aria-labelledby="stand-comparison-title" className="not-prose my-10">
        <h2 id="stand-comparison-title" className="font-serif text-2xl sm:text-3xl text-white mb-4">Compare stand proposals against the same brief</h2>
        <p className="text-gray-300 leading-relaxed mb-6">Use one checklist for each builder so you can compare the same work. Mark every item as included, excluded or supplied by others before approving the quote.</p>
        <div className="overflow-x-auto rounded-xl border border-white/15">
          <table className="block w-full text-left text-sm md:table md:text-base">
            <caption className="block w-full p-4 text-left text-gray-300 md:table-caption">Stand quote comparison checklist. Compare each proposal line by line.</caption>
            <thead className="hidden bg-fann-charcoal-light text-fann-gold md:table-header-group"><tr><th scope="col" className="p-4">Part of the brief</th><th scope="col" className="p-4">What to confirm</th><th scope="col" className="p-4">Why it matters</th></tr></thead>
            <tbody className="block md:table-row-group"><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">Stand allocation</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Show, venue, hall, dimensions and open sides</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Layout and site access must match the allocated space.</td></tr><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">Visitor activity</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Products, demonstrations, reception, meetings and storage</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">The design needs to support the work visitors will do.</td></tr><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">Build specification</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Drawings, materials, finishes, graphics and lighting</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Compare the same specification, not only the headline total.</td></tr><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">Other suppliers</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Furniture, AV, internet and venue services</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Name what is included, excluded or supplied by others.</td></tr><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">Submissions and dates</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Current manual, drawing deadlines and installation window</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Confirm responsibilities before production; show opening is not the build-up deadline.</td></tr><tr className="block border-t border-white/10 md:table-row"><th scope="row" className="block p-4 pb-1 align-top font-semibold text-fann-gold md:table-cell md:pb-4 md:text-white">After the show</th><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Dismantling, transport, reuse and storage requirements</td><td className="block p-4 pt-2 align-top text-gray-300 md:table-cell md:pt-4">Include only the services agreed in the quotation.</td></tr></tbody>
          </table>
        </div>
        <p className="mt-4"><Link to="/insights/shell-scheme-vs-custom-vs-modular-stands" className="text-fann-gold underline underline-offset-4">Compare shell scheme, custom and modular stand approaches</Link></p>
      </section>
      <section aria-labelledby="stand-show-planning">
        <h2 id="stand-show-planning">{standPlanning.heading}</h2>
        <p>{standPlanning.intro}</p>
        <ul>{standPlanning.shows.map(show => <li key={show.path}><Link to={show.path}>{show.label}</Link></li>)}</ul>
      </section>
      <h2>From floor plan to handover</h2>
      <ol>
        <li><strong>Brief and site details:</strong> Share your show, venue, stand size, deadline, floor plan and what visitors should be able to do in the space.</li>
        <li><strong>Concept and scope:</strong> We develop a layout and visual direction, then agree the materials, graphics and build scope before production.</li>
        <li><strong>Technical planning:</strong> Drawings, logistics and venue submission needs are checked against the agreed design and show schedule.</li>
        <li><strong>Fabrication:</strong> Our <Link to="/services/exhibition-stand-fabrication-dubai">fabrication team</Link> produces the approved elements and prepares them for site installation.</li>
        <li><strong>Installation and handover:</strong> We coordinate the on-site build and check the finished space before opening. Dismantling can be included in the agreed scope.</li>
      </ol>

      <h2>Exhibition stands from FANN's project archive</h2>
      <p>These stand photographs and captions come from the exhibition profile you supplied. Each name stays with its original image; a year is shown only where that profile states it. The photos show stand environments, not a promise of a specific layout or feature for your project.</p>
      <div className="not-prose grid gap-6 sm:grid-cols-2 lg:grid-cols-3 my-10">
        {standPhotos.map(({ file, name, event, place, year }) => (
          <figure key={file} className="overflow-hidden rounded-lg border border-white/10 bg-fann-charcoal-light">
            <img src={`/images/stands/${file}.webp`} alt={`${name} exhibition stand photographed at ${event}, ${place}${year ? ` (${year})` : ''}`} loading="lazy" decoding="async" width="1600" height="1400" className="w-full aspect-[8/7] object-cover" />
            <figcaption className="px-4 py-4 text-white">
              <strong className="block text-base text-fann-gold">{name}</strong>
              <span className="block mt-1 text-sm text-gray-300">{event}, {place}{year ? ` (${year})` : ''}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="text-sm">Source: FANN Profile A, exhibition and events, selected work pages 8, 9, 11, 13, 14, 16, 18, 19 and 20. Photos were adjusted for web display, without changing the stands.</p>

      <h2>See the build quality in completed projects</h2>
      <p>These are documented event and exhibition environments, not examples of a standard trade-show booth or a promise that every stand will include the same features:</p>
      <ul>
        <li><Link to="/portfolio/icons-of-porsche-2025-dubai">Outdoor event structures at Dubai Design District, Dubai (2025)</Link> - a timber entrance, display structures and stage environments.</li>
        <li><Link to="/portfolio/special-olympics-uae-unified-champion-schools-2025">Award ceremony build, UAE (2025)</Link> - sculpted stage arches, portrait panels and a lit stage.</li>
        <li><Link to="/portfolio/national-expression-adek-abu-dhabi">Walk-through exhibition gallery, Abu Dhabi</Link> - curved display walls, artwork lighting and seating islands.</li>
      </ul>
      <p>Browse the <Link to="/portfolio">portfolio</Link> for project photography. We will shape your stand proposal around your own show requirements.</p>

      <h2>{standPlanning.offer}</h2>
      <p>{standPlanning.quoteStep}</p>
      <div className="not-prose my-8 flex flex-wrap items-center gap-3">
        <a href={standPlanning.whatsapp} className="inline-flex min-h-12 items-center rounded-full border border-fann-gold px-5 py-3 font-bold text-fann-gold hover:bg-fann-gold/10">{standPlanning.whatsappLabel}</a>
        <Link to="/exhibition-stand-quote" className="inline-flex min-h-12 items-center rounded-full bg-fann-gold px-5 py-3 font-bold text-black hover:bg-fann-gold/90">Use the quote form</Link>
      </div>
      <p lang="ar" dir="rtl"><Link to="/ar/exhibition-stands-dubai" className="text-fann-gold underline">اقرأ دليل أجنحة المعارض باللغة العربية</Link></p>
      <FaqAccordion faqs={faqs} />
    </ServicePageLayout>
  </AnimatedPage>
  );
};

export default CustomStandsPage;
