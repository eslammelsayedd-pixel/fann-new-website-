import buyerFaqs from '../../data/buyerScopeFaqs.json';
import React from 'react';
import AnimatedPage from '../../components/AnimatedPage';
import SEO from '../../components/SEO';
import ServicePageLayout from '../../components/ServicePageLayout';
import FaqAccordion from '../../components/FaqAccordion';
import { Link } from 'react-router-dom';
import { fabricationBriefHref, fabricationBriefLabel, fabricationDesignLabel, fabricationSalesEmail } from '../../data/fabricationBrief.js';

const pageTitle = "Exhibition Stand Fabrication Dubai";
const heroImage = '/images/stands/1-trevos-light-middle-east.webp';

const breadcrumbs = [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: pageTitle, path: '/services/exhibition-stand-fabrication-dubai' }
];

const faqs = buyerFaqs['/services/exhibition-stand-fabrication-dubai'];

const schema = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Service",
            "serviceType": "Exhibition Stand Fabrication",
            "name": "Exhibition Stand Fabrication Dubai",
            "description": "FANN fabricates exhibition stands for UAE exhibitors and international agencies through its workshop, with production and installation scope agreed for each show.",
            "provider": { "@type": "Organization", "name": "FANN" },
            "areaServed": [{ "@type": "City", "name": "Dubai" }, { "@type": "City", "name": "Abu Dhabi" }]
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": breadcrumbs.map((crumb, index) => ({
                "@type": "ListItem",
                "position": index + 1,
                "name": crumb.name,
                "item": `https://fann.ae${crumb.path}`
            }))
        },
        {
            "@type": "FAQPage",
            "mainEntity": faqs.map(faq => ({
                "@type": "Question",
                "name": faq.question,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": faq.answer
                }
            }))
        }
    ]
};

const FabricationPage: React.FC = () => {
  return (
    <AnimatedPage>
      <SEO
        title="Exhibition Stand Fabrication Dubai & Abu Dhabi | White-Label Agency Partner | FANN"
        description="UAE exhibition stand fabrication for international agencies. Request white-label or build-only delivery in Dubai and Abu Dhabi against your approved design and agreed scope."
        schema={schema}
      />
      <ServicePageLayout
        heroImage={heroImage}
        heroAltText="TREVOS completed stand at Light Middle East, Dubai, 2023. Project reference, not a workshop photograph."
        pageTitle="Exhibition Stand Fabrication for Dubai Shows"
        pageDescription="FANN fabricates exhibition stands for Dubai shows through its in-house joinery workshop, coordinated from its Dubai office. The production brief connects approved drawings, agreed materials and graphics to the actual venue access and installation window."
        heroAction={{ label: fabricationBriefLabel, href: fabricationBriefHref }}
        heroSecondaryAction={{ label: fabricationDesignLabel, path: "/exhibition-stand-quote" }}
        breadcrumbs={breadcrumbs}
      >
        <h2>From approved drawings to the exhibition floor</h2>
        <p>FANN supports exhibition stand fabrication for Dubai shows through its in-house joinery workshop. Our Dubai office coordinates the project. The production and installation scope is agreed around the stand allocation, approved design and venue access, rather than a standard promise for every build.</p>
        <p>Send your show, venue, dimensions, open sides, drawings, graphics requirements and deadline. If you need the concept developed as well, see our <Link to="/services/custom-exhibition-stands-dubai">custom exhibition stand design and build service</Link>.</p>
        <h2>White-label exhibition stand fabrication for international agencies</h2>
        <p>If your overseas exhibition agency already has an approved stand or national pavilion design for DWTC, Dubai Exhibition Centre or ADNEC Abu Dhabi, FANN can review the drawings for build-only local fabrication and installation. White-label or co-delivery arrangements can be discussed before appointment; the exact production scope, client-contact boundaries and confidentiality terms must be agreed in writing.</p>
        <p>Agree three things before sharing confidential files: the agency’s approved drawing revision and creative sign-off; the local workshop, logistics, assembly and installation work packages; and the assigned responsibility for engineering, venue approvals, rigging, power, site support and dismantling. If the project includes multiple exhibitors, storage or a double deck, agree the participant schedule, measured scope and qualified specialist responsibilities before pricing.</p>
        <p>To get a fabrication estimate, send the show and venue, stand dimensions, drawing revision or BOQ, key finishes, build-up and dismantling dates, and any items your team will supply. If you only have a render, include the floor plan and mark the dimensions still to be confirmed.</p>
        <p>See existing FANN project references at all three major venues:</p>
        <ul>
          <li><Link to="/portfolio/sipa-gulfood-manufacturing-2026">SIPA, Gulfood Manufacturing, DWTC Dubai</Link></li>
          <li><Link to="/portfolio/discover-fujairah-gitex-2026">Discover Fujairah, GITEX Global 2026, Dubai Exhibition Centre</Link></li>
          <li><Link to="/portfolio/mitsubishi-heavy-industries-adipec-2026">Mitsubishi Heavy Industries, ADIPEC 2026, ADNEC Abu Dhabi</Link></li>
          <li><Link to="/portfolio/flow-line-controls-teco-tms-adipec-2026">Flow Line Controls / TECO / TMS, ADIPEC 2026, ADNEC Abu Dhabi</Link></li>
          <li><Link to="/portfolio/serh-group-adipec-2026">SERH Group, ADIPEC 2026, ADNEC Abu Dhabi</Link></li>
        </ul>
        <p>For a multi-exhibitor brief, read our <Link to="/country-pavilion-exhibition-stand-builder-uae">country pavilion scope guide</Link> and <Link to="/adnec-exhibition-stand-design-abu-dhabi">ADNEC venue planning guide</Link>.</p>
        <p>These show actual completed or build-up work; they do not imply organiser endorsement or prove a particular agency relationship. <Link to="/our-workshop">See FANN’s production workshop.</Link></p>
        <p><a href={fabricationBriefHref}>{fabricationBriefLabel}</a> to open a draft with the details needed for a quote. Prefer not to use an email app? <Link to="/contact#agency-fabrication-brief">Send a written fabrication brief online</Link> and FANN Sales can review it. The form does not accept attachments. For drawings, use <strong>{fabricationSalesEmail}</strong> after sharing terms are agreed.</p>
        <h2>One fabrication brief, three locations</h2>
        <p>The office, workshop and exhibition hall have different jobs. Use this production-release checklist to connect them without assuming that a finished stand photograph establishes the scope or technical requirements of your new build.</p>
        <div className="not-prose grid gap-4 my-8 sm:grid-cols-2">
          <section className="rounded-lg border border-gray-300 dark:border-white/15 p-5"><h3 className="text-lg font-bold text-gray-900 dark:text-fann-gold mb-3">Dubai office: coordinate the brief</h3><p className="text-gray-700 dark:text-gray-300 leading-relaxed">Confirm the show, exact venue, stand allocation, current manual and the people authorised to approve drawings and changes.</p></section>
          <section className="rounded-lg border border-gray-300 dark:border-white/15 p-5"><h3 className="text-lg font-bold text-gray-900 dark:text-fann-gold mb-3">Our workshop: define production</h3><p className="text-gray-700 dark:text-gray-300 leading-relaxed">Agree the drawing revision, material and finish specification, quantities, graphics and any sample review before releasing the relevant work.</p></section>
          <section className="rounded-lg border border-gray-300 dark:border-white/15 p-5"><h3 className="text-lg font-bold text-gray-900 dark:text-fann-gold mb-3">Exhibition venue: plan the handover</h3><p className="text-gray-700 dark:text-gray-300 leading-relaxed">Confirm submission responsibilities, access, transport and installation against the actual organiser and venue instructions. A workshop location is not venue accreditation.</p></section>
          <section className="rounded-lg border border-gray-300 dark:border-white/15 p-5"><h3 className="text-lg font-bold text-gray-900 dark:text-fann-gold mb-3">After the show: name the next scope</h3><p className="text-gray-700 dark:text-gray-300 leading-relaxed">State any dismantling, return transport, storage and reuse requirements in the quotation. Do not assume they follow automatically from fabrication.</p></section>
        </div>
        <p>Looking for a reusable approach instead? Compare the brief with our <Link to="/services/modular-exhibition-systems-dubai">modular exhibition systems</Link>. For a wider project scope, see <Link to="/services/turnkey-exhibition-services-uae">turnkey exhibition services</Link>.</p>
        <h2>Agree the fabrication scope before production</h2>
        <ol>
          <li><strong>Drawings and responsibilities:</strong> Identify what FANN will fabricate and what the exhibitor or another supplier will provide.</li>
          <li><strong>Materials and finishes:</strong> Confirm the specification, quantities, finish expectations and any sample approval in the quote.</li>
          <li><strong>Venue requirements:</strong> Check the current exhibitor manual, submission dates, fire documentation, loads and electrical requirements for the actual design.</li>
          <li><strong>Production and site access:</strong> Agree the dependencies, transport, installation window and handover checks. Dismantling is included only when stated.</li>
        </ol>
        <h2>TREVOS at Light Middle East</h2>
        <figure className="not-prose my-8">
          <img src="/images/stands/1-trevos-light-middle-east.webp" alt="TREVOS stand at Light Middle East, Dubai, 2023, from FANN's supplied project archive" loading="lazy" width="1600" height="1400" className="w-full rounded-md" />
          <figcaption className="mt-3 text-sm text-gray-500 dark:text-gray-300">TREVOS, Light Middle East, Dubai, 2023. The completed project photo shows the stand layout; it does not establish workshop machinery, material grades, structural capacity or a production duration.</figcaption>
        </figure>
        <p><Link to="/portfolio/trevos-light-middle-east">See the TREVOS project reference</Link> and the <Link to="/portfolio">FANN portfolio</Link>. The new build will be quoted against your own brief, not inferred from this photograph.</p>
        <h2>What to confirm in the quote</h2>
        <p>Confirm graphics, transport, installation, venue submissions and any dismantling separately. Organiser charges, power, rigging, furniture, AV, storage and changes after design approval should be named as included, excluded or supplied by others. A fabrication quote is not a guarantee of venue approval or a fixed completion date before the dependencies are checked.</p>
        <div className="my-8 text-center">
          <a href={fabricationBriefHref} className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-fann-gold px-7 py-3 font-bold text-black">{fabricationBriefLabel}</a>
          <Link to="/contact#agency-fabrication-brief" className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-fann-gold px-7 py-3 font-bold text-fann-gold ml-0 mt-3 sm:ml-3 sm:mt-0">Send a written fabrication brief online</Link>
        </div>

        <FaqAccordion faqs={faqs} />
      </ServicePageLayout>
    </AnimatedPage>
  );
};

export default FabricationPage;
