
import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import AnimatedPage from '../components/AnimatedPage';
import SEO from '../components/SEO';
import buyerPages from '../data/buyerPages.json';
import moneyPages from '../data/moneyPages26Nov.json';
import integratedServices from '../data/integratedServicesProof.json';
import { Layers, Calendar, PenTool, CheckCircle, ArrowRight } from 'lucide-react';

interface ServiceSectionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  image: string;
  services: string[];
  imagePosition?: 'left' | 'right';
  link: string;
  relatedLink?: { path: string; label: string };
}

const buttonTransition = { type: 'spring', stiffness: 400, damping: 17 } as const;

const ServiceSection: React.FC<ServiceSectionProps> = ({ icon, title, description, image, services, imagePosition = 'right', link, relatedLink }) => {
  const imageVariants = {
    offscreen: { opacity: 0, x: imagePosition === 'right' ? 40 : -40 },
    onscreen: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 50, duration: 0.8 } }
  } as const;
  
  const textVariants = {
    offscreen: { opacity: 0, y: 50 },
    onscreen: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 50, duration: 0.8, delay: 0.2 } }
  } as const;

  return (
    <motion.section 
      className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 overflow-hidden"
      initial="offscreen"
      whileInView="onscreen"
      viewport={{ once: true, amount: 0.15 }}
    >
      <div className={`grid md:grid-cols-2 gap-12 items-center`}>
        <motion.div className={`order-2 ${imagePosition === 'left' ? 'md:order-2' : 'md:order-1'}`} variants={textVariants}>
          <div className="flex items-center gap-4 mb-4">
            <div className="text-fann-gold">{icon}</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-fann-gold break-words min-w-0">{title}</h2>
          </div>
          <p className="text-gray-300 mb-6 leading-relaxed">{description}</p>
          <ul className="space-y-3 mb-8">
            {services.map((service, index) => (
              <li key={index} className="flex items-center gap-3">
                <CheckCircle className="text-fann-gold w-5 h-5 flex-shrink-0" />
                <span className="text-gray-300">{service}</span>
              </li>
            ))}
          </ul>
           <Link to={link}>
              <motion.button 
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  transition={buttonTransition}
                  className="border-2 border-fann-gold text-fann-gold font-bold py-3 px-8 rounded-full text-base uppercase tracking-wider flex items-center gap-2 group transition-all duration-300 hover:bg-fann-gold/10"
              >
                  Learn More
                  <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
          </Link>
          {relatedLink && <p className="mt-6"><Link to={relatedLink.path} className="text-fann-gold underline underline-offset-4">{relatedLink.label}</Link></p>}
        </motion.div>
        <motion.div className={`order-1 ${imagePosition === 'left' ? 'md:order-1' : 'md:order-2'}`} variants={imageVariants}>
          <picture>
            {image.includes("?") && <source srcSet={`${image}&fm=webp`} type="image/webp" />}
            {image.includes("?") && <source srcSet={image} type="image/jpeg" />}
            <img 
              src={image} 
              alt={title} 
              className="rounded-sm shadow-2xl w-full h-auto object-cover grayscale hover:grayscale-0 transition-all duration-700 border border-white/10" 
              loading="lazy"
              width="532"
              height="299"
            />
          </picture>
        </motion.div>
      </div>
    </motion.section>
  );
};

const servicesData = [
    {
        icon: <Layers size={40} />,
        title: "Exhibition Services",
        description: "From custom stands to versatile modular systems, our exhibition services are comprehensive. We offer turnkey solutions, managing everything from design and in-house fabrication to logistics and on-site installation, ensuring a powerful and stress-free presence at any trade show.",
        image: "/images/stands/2-bayara-gulfood.webp",
        services: [ "Custom Stand Design & Build", "Modular & Reusable Systems", "Turnkey Project Management", "In-House Fabrication & Production" ],
        imagePosition: "right" as "right",
        link: "/services/custom-exhibition-stands-dubai",
        relatedLink: { path: "/exhibition-stands-abu-dhabi", label: "Exhibition stands in Abu Dhabi" }
    },
    {
        icon: <Calendar size={40} />,
        title: "Corporate Event Management",
        description: "Event setup and production build around your venue, audience flow and opening date. See a documented Dubai event build and send us the structures, floor plan and technical brief you need.",
        image: "/images/projects/special-olympics-ucs-2025/02.webp",
        services: [ "Stage & Scenic Structures", "Branded Installations", "Display & Demonstration Areas", "Fabrication & Site Installation" ],
        imagePosition: "left" as "left",
        link: "/event-setup-dubai"
    },
    {
        icon: <PenTool size={40} />,
        title: "Interior Design & Commercial Fit-Out",
        description: "Our design and build philosophy for interiors centers on creating spaces that are both beautiful and functional. We manage the entire process from concept to completion, designing and constructing inspiring commercial environments and luxurious residential properties that reflect your unique identity.",
        image: "/images/projects/12-fitout-083326945a28e26dcce364ee1c3fff52c36ba3cb.webp",
        services: [ "Comprehensive Space Planning", "Concept & Mood Board Development", "Custom Furniture & Joinery Design", "Complete Fit-Out & Project Management", "Turnkey Design & Build Solutions" ],
        imagePosition: "right" as "right",
        link: "/fit-out-dubai"
    }
];

const servicesSchema = servicesData.map(service => ({
    "@context": "https://schema.org",
    "@type": "Service",
    "serviceType": service.title,
    "name": service.title,
    "url": `https://fann.ae${service.link}`,
    "provider": { "@type": "Organization", "@id": "https://fann.ae" },
    "areaServed": { "@type": "Country", "name": "United Arab Emirates" },
    "description": service.description,
    "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": `${service.title} Offerings`,
        "itemListElement": service.services.map(serviceName => ({
            "@type": "Offer",
            "itemOffered": { "@type": "Service", "name": serviceName }
        }))
    }
}));


const ServicesPage: React.FC = () => {
  return (
    <AnimatedPage>
      <SEO
          title="Exhibition, Event & Interior Design Services in Dubai | FANN"
          description="Exhibition stand design and build, event setup and interior fit-out in Dubai and Abu Dhabi. In-house workshop, 200+ projects. Get 3 free stand designs within 24 hours."
      >
          <script type="application/ld+json">
              {JSON.stringify(servicesSchema)}
          </script>
      </SEO>
      <div className="bg-fann-charcoal pt-32 pb-20 text-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-serif font-bold text-fann-gold mb-4">{integratedServices.heading}</h1>
          <p className="max-w-3xl text-lg text-gray-300 font-light leading-relaxed">{integratedServices.intro} Stand clients receive 3 free designs within 24 hours of sending a brief; fit-out enquiries go to business@fann.ae.</p>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto">
            As a full-service design and build firm, we deliver end-to-end solutions with precision, creativity, and a commitment to excellence.
          </p>
        </div>

        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-labelledby="integrated-services-title">
          <h2 id="integrated-services-title" className="text-3xl md:text-4xl font-serif text-fann-gold mb-4">{integratedServices.sectionTitle}</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {integratedServices.cards.map(card => <article key={card.title} className="flex flex-col border border-white/15 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-white mb-3">{card.title}</h3>
              <p className="text-gray-300 leading-relaxed flex-1 mb-4">{card.detail}</p>
              <Link to={card.projectHref} className="text-fann-gold underline underline-offset-4 mb-3">{card.project}</Link>
              <Link to={card.serviceHref} className="text-gray-200 underline underline-offset-4 mb-5">{card.service}</Link>
              <Link to={card.ctaHref} className="inline-flex min-h-12 items-center justify-center rounded-full border border-fann-gold px-4 py-3 font-bold text-fann-gold hover:bg-fann-gold hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold">{card.cta}</Link>
            </article>)}
          </div>
          <p className="mt-4 text-sm text-gray-400">{integratedServices.note}</p>
          <Link to={integratedServices.workshopHref} className="inline-block mt-4 text-fann-gold underline underline-offset-4">{integratedServices.workshopLabel}</Link>
        </section>

        {servicesData.map((service, index) => (
            <div key={index} className={index % 2 !== 0 ? 'bg-fann-charcoal-light border-y border-white/5' : ''}>
                <ServiceSection {...service} />
            </div>
        ))}
        
         <section className="container mx-auto px-4 sm:px-6 lg:px-8 mt-16" aria-labelledby="buyer-guides-title">
          <h2 id="buyer-guides-title" className="text-3xl md:text-4xl font-serif text-fann-gold mb-4">Find a stand or fit-out planning guide</h2>
          <p className="text-gray-300 max-w-3xl mb-8">Choose your show, venue or service. Each guide explains the brief to prepare, completed project references and the scope to confirm before a quote.</p>
          {['Dubai', 'Abu Dhabi'].map(city => <div key={city} className="mb-10">
            <h3 className="text-2xl font-serif text-white mb-4">{city}</h3>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries({...buyerPages,...moneyPages}).filter(([path, page]) => !/riyadh|jeddah/.test(path) && (page.city || 'Abu Dhabi') === city).map(([path, page]) => <li key={path}>
                <Link to={path} lang={page.lang || 'en'} dir={page.direction || 'ltr'} className="block h-full rounded-lg border border-white/15 px-5 py-4 text-gray-200 hover:text-fann-gold hover:border-fann-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold">{page.heading}</Link>
              </li>)}
            </ul>
          </div>)}
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mt-16">
            <div className="text-center bg-gradient-to-r from-fann-gold/20 to-transparent p-1 rounded-lg border border-fann-gold/20">
                 <div className="bg-black/40 rounded-lg py-16 px-8">
                    <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4 text-white">Have a Project in Mind?</h2>
                    <p className="max-w-2xl mx-auto text-gray-400 mb-8">Let's turn your vision into a reality. Contact us today for a complimentary consultation with our design experts.</p>
                    <Link to="/book-consultation">
                        <motion.button 
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            transition={buttonTransition}
                            className="bg-fann-gold text-black font-bold py-3 px-8 rounded-full text-lg uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-fann-gold/40"
                        >
                            Book a Consultation
                        </motion.button>
                    </Link>
                 </div>
            </div>
        </section>

      </div>
    </AnimatedPage>
  );
};

export default ServicesPage;
