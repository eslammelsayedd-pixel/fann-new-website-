import page from '../../commercialScopePage.json';
import buyerFaqs from '../../data/buyerScopeFaqs.json';
import React, { useEffect } from 'react';
import AnimatedPage from '../../components/AnimatedPage';
import SEO from '../../components/SEO';
import ServicePageLayout from '../../components/ServicePageLayout';
import FaqAccordion from '../../components/FaqAccordion';
import { Link, useLocation } from 'react-router-dom';

const path = '/fit-out-dubai';

const breadcrumbs = [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Commercial Fit-Out Dubai', path },
];

const deliver = [
  'Partitioning',
  'Ceilings',
  'Flooring',
  'Custom joinery and panelling',
  'MEP coordination',
  'Final finishes',
];

const proof = [
  {
    "img": "/images/projects/182-fitout-a1a8a8232334eb205ddcd9c1aeff8301078aab74.webp",
    "alt": "AB Prime Realty Office interior from FANN project archive",
    "caption": "AB Prime Realty Office - Dubai, 2025 - 10,118 sq ft",
    "link": "/portfolio/fit-out/42-ab-prime-realty-office"
  },
  {
    "img": "/images/projects/186-fitout-a321ed2036ac59ab5156d5f635b75a44b9dbd8b3.webp",
    "alt": "Adaline Restaurant interior from FANN project archive",
    "caption": "Adaline Restaurant - Dubai, 2024 - 6,000 sq ft",
    "link": "/portfolio/fit-out/24-adaline-restaurant"
  },
  {
    "img": "/images/projects/109-fitout-572a19833891731b140968ccbb6bd3b78b4570f9.webp",
    "alt": "Aspris Clinic - City Walk interior from FANN project archive",
    "caption": "Aspris Clinic - City Walk - Dubai, 2024 - 5,490 sq ft",
    "link": "/portfolio/fit-out/30-aspris-clinic-city-walk"
  }
];

const concepts = [
  { img: '/images/concepts/clinic.webp', title: 'Clinic reception', text: 'Curved reception desk with fluted oak front, terrazzo floor, calm sage palette and a waiting lounge planned around patient flow.' },
  { img: '/images/concepts/cafe.webp', title: 'Specialty coffee and restaurant', text: 'Ribbed walnut bar with stone top, open display shelving, banquette seating and warm pendant lighting.' },
  { img: '/images/concepts/retail.webp', title: 'Boutique retail', text: 'Travertine display table, backlit oak niches, brass rails and a curved fitting room in a warm neutral palette.' },
];

const faqs = [...page.faqs, ...buyerFaqs['/fit-out-dubai'].slice(5)];

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      serviceType: 'Commercial Fit-Out',
      name: 'Commercial Fit-Out Contractor Dubai',
      description: page.intro,
      provider: { '@type': 'Organization', name: 'FANN', url: 'https://fann.ae', telephone: '+971505667502', email: 'business@fann.ae' },
      areaServed: [{ '@type': 'City', name: 'Dubai' }, { '@type': 'City', name: 'Abu Dhabi' }],
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `https://fann.ae${c.path}` })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
    },
  ],
};

const FitOutDubaiPage: React.FC = () => {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash !== '#send-fit-out-brief') return;
    const brief = document.getElementById('send-fit-out-brief');
    brief?.focus({ preventScroll: true });
    brief?.scrollIntoView();
  }, [hash, key]);

  return (
  <AnimatedPage>
    <SEO
      title="Commercial Fit-Out Contractor in Dubai | In-House Joinery | FANN"
      description={page.description}
      schema={schema}
    />
    <ServicePageLayout
      heroImage="/images/site/workshop-carpentry.webp"
      heroAltText="Joinery being cut in the FANN workshop"
      pageTitle="Commercial Interior Fit-Out in Dubai"
      pageDescription={page.intro}
      heroAction={{ label: "Send your drawings or BOQ", path: "#send-fit-out-brief" }}
      breadcrumbs={breadcrumbs}
    >
      <p className="lead">{page.intro}</p>
      {page.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2><p>{section.text}</p></section>)}
      <h2>Define the quoted work</h2>
      <ul className="columns-1 md:columns-2">{deliver.map(item => <li key={item}>{item}</li>)}</ul>
      <p>Name inclusions, exclusions and work supplied by others. Review equipment, specialist services, submissions, fees and any unresolved existing conditions separately.</p>

      <h2>Completed commercial fit-outs in Dubai</h2>
      <p>Explore documented office, restaurant and healthcare interiors from FANN's project archive. Each project links to its own photographs and details, so you can review work relevant to your space rather than rely on concept images.</p>
      <div className="not-prose grid md:grid-cols-3 gap-6 my-8">
        {proof.map(p => (
          <Link key={p.img} to={p.link} className="block bg-fann-charcoal-light border border-white/10 rounded-lg overflow-hidden hover:border-fann-gold transition-colors">
            <img src={p.img} alt={p.alt} loading="lazy" width="1200" height="675" className="w-full aspect-video object-cover" />
            <p className="p-4 text-sm text-gray-300">{p.caption}</p>
          </Link>
        ))}
      </div>

      <section id="retail-kiosk-proof" aria-labelledby="retail-kiosk-heading">
        <h2 id="retail-kiosk-heading">{page.retailProof.heading}</h2>
        <p>{page.retailProof.intro}</p>
        <div className="not-prose grid sm:grid-cols-2 lg:grid-cols-3 gap-6 my-8">
          {page.retailProof.items.map(item => (
            <Link key={item.path} to={item.path} className="block bg-fann-charcoal-light border border-white/10 rounded-lg overflow-hidden hover:border-fann-gold transition-colors">
              <img src={item.image} alt={item.alt} loading="lazy" width={item.width} height={item.height} className="w-full h-52 object-contain bg-black/20" />
              <p className="p-4 text-sm text-gray-300">{item.title} · View portfolio photographs</p>
            </Link>
          ))}
        </div>
        <p>{page.retailProof.brief}</p>
        <p><Link to="/retail-kiosk-display-fabrication-uae">Explore retail pop-up kiosk and display fabrication, scope checklist and temporary event planning.</Link></p>
        <p><Link to="/contact#commercial-fit-out-brief">Send your retail kiosk or display brief</Link> or email drawings to <a href="mailto:business@fann.ae">business@fann.ae</a>.</p>
      </section>

      <h2 id="send-fit-out-brief" tabIndex={-1} className="scroll-mt-28">Send your drawings and scope</h2>
      <p>Email the unit details, current photographs, drawings or BOQ to <a href="mailto:business@fann.ae">business@fann.ae</a>. Add the intended use, access constraints and preferred opening date. Confirm the drawings, finishes and service responsibilities before work is released.</p>
      <p>Prefer to start without files? <Link to="/contact#commercial-fit-out-brief">Send a written fit-out brief</Link>. The contact form does not accept attachments.</p>
      <p>For specialist spaces, review our <Link to="/restaurant-fit-out-dubai">restaurant</Link>, <Link to="/clinic-fit-out-dubai">clinic</Link> and <Link to="/villa-renovation-dubai">villa renovation</Link> pages. The <Link to="/fit-out-company-dubai">office and commercial fit-out company page</Link> includes further existing office project photographs.</p>

      <h2 id="design-concepts">Design concepts</h2>
      <p>These are design concepts created by FANN to show how we approach clinic, restaurant and retail interiors. They are concept visuals, not photos of completed projects. The actual design and any concept scope are agreed for your site; these images are not a free design offer or a promised turnaround.</p>
      <div className="not-prose grid md:grid-cols-3 gap-6 my-8">
        {concepts.map(c => (
          <figure key={c.img} className="bg-fann-charcoal-light border border-fann-gold/40 rounded-lg overflow-hidden">
            <div className="relative">
              <img src={c.img} alt={`Design concept by FANN: ${c.title.toLowerCase()} interior (concept visual, not a completed project)`} loading="lazy" width="1200" height="675" className="w-full aspect-video object-cover" />
              <span className="absolute top-3 left-3 bg-fann-gold text-black text-xs font-bold uppercase tracking-wider px-3 py-1 rounded">Design Concept</span>
            </div>
            <figcaption className="p-5">
              <p className="text-xs uppercase tracking-wider text-fann-gold mb-1">Design Concept - designed by FANN</p>
              <h3 className="text-lg font-serif text-white mb-2">{c.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{c.text}</p>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="not-prose my-10 p-8 border border-fann-gold/40 rounded-lg text-center">
        <p className="text-xl text-white font-serif mb-4">Opening a new site or refreshing an existing one? Tell us about it.</p>
        <p className="text-gray-300 mb-6"><a href="mailto:business@fann.ae" className="text-fann-gold">business@fann.ae</a> &middot; <a href="tel:+971505667502" className="text-fann-gold">+971 50 566 7502</a></p>
        <Link to="/contact#commercial-fit-out-brief" className="bg-fann-gold text-black font-bold py-3 px-8 rounded-full uppercase tracking-wider inline-block">Send a written fit-out brief</Link>
      </div>

      <h2>Explore fit-out and renovation services</h2>
      <p>Find the service that fits your space:</p>
      <ul>
        <li><Link to="/restaurant-fit-out-dubai">Restaurant fit-out in Dubai</Link></li>
        <li><Link to="/clinic-fit-out-dubai">Clinic fit-out in Dubai</Link></li>
        <li><Link to="/villa-renovation-dubai">Villa renovation in Dubai</Link></li>
      </ul>

      <FaqAccordion faqs={faqs} />

      <p className="mt-8">We also deliver office, clinic and school fit-out and renovation projects across Dubai and Abu Dhabi. <Link to="/contact#commercial-fit-out-brief">Tell us about your space</Link>.</p>
    </ServicePageLayout>
  </AnimatedPage>
  );
};

export default FitOutDubaiPage;
