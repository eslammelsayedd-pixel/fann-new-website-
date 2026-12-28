import React from 'react';
import AnimatedPage from '../components/AnimatedPage';
import { motion } from 'framer-motion';
import SEO, { FannCredentials } from '../components/SEO';
import { Link } from 'react-router-dom';
import aboutIdentity from '../data/aboutIdentity.json';

const aboutPageSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "url": "https://fann.ae/about",
    "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": "https://fann.ae/about"
    },
    "about": {
        "@type": "Organization",
        "@id": "https://fann.ae"
    }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2, delayChildren: 0.2 },
  },
} as const;

const itemVariants = {
  hidden: { y: 30, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 50 },
  },
} as const;


const AboutPage: React.FC = () => {
    const aboutImageUrl = "/images/stands/9-abbott-arab-health.webp";
  return (
    <AnimatedPage>
        <SEO
            title={aboutIdentity.title}
            description={aboutIdentity.description}
            schema={aboutPageSchema}
        />
      <div className="min-h-screen bg-fann-charcoal pt-32 pb-20 text-white">
        <motion.div 
            className="container mx-auto px-4 sm:px-6 lg:px-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
          <div className="text-center">
            <Link to="/our-workshop" className="inline-block text-fann-gold underline underline-offset-4 mb-6">See our workshop</Link>
            <motion.h1 variants={itemVariants} className="text-5xl font-serif font-bold text-fann-gold mb-4">About FANN</motion.h1>
            <motion.p variants={itemVariants} className="text-xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
              {aboutIdentity.intro}
            </motion.p>
          </div>
           <motion.div variants={itemVariants} className="mt-12 mb-16">
            <picture>
                <source srcSet={aboutImageUrl} type="image/webp" />
                <img 
                    src={aboutImageUrl} 
                    alt="Abbott exhibition stand at Arab Health." 
                    className="rounded-lg shadow-2xl mx-auto opacity-90" 
                    loading="lazy"
                    width="1260"
                    height="840"
                />
            </picture>
          </motion.div>
<section aria-labelledby="fann-location-heading" className="max-w-4xl mx-auto mb-14 border border-white/15 p-6 sm:p-10 rounded-lg">
            <h2 id="fann-location-heading" className="font-serif text-3xl text-fann-gold mb-6">{aboutIdentity.heading}</h2>
            <div className="grid sm:grid-cols-2 gap-6 text-gray-300">
              <div><h3 className="font-semibold text-white mb-2">Dubai office</h3><p>{aboutIdentity.office}</p></div>
              <div><h3 className="font-semibold text-white mb-2">Umm Al Quwain workshop</h3><p>{aboutIdentity.workshop}</p></div>
            </div>
            <p className="mt-6 leading-relaxed text-gray-300">{aboutIdentity.note}</p>
            <nav aria-label="Verify FANN services and contact" className="mt-6 grid sm:grid-cols-2 gap-4">
              {aboutIdentity.links.map(link => <Link key={link.href} to={link.href} className="inline-flex min-h-11 items-center text-fann-gold underline underline-offset-4">{link.label}</Link>)}
            </nav>
          </section>
          <FannCredentials/>
          <motion.div variants={itemVariants} className="max-w-3xl mx-auto text-lg text-gray-300 space-y-6 text-left leading-loose">
            <p>
              Our philosophy is built on a dual commitment: relentless innovation and uncompromising excellence. We merge cutting-edge technology and global design trends with a deep understanding of the regional culture and market. This unique synthesis allows us to deliver experiences that are not only visually stunning but also strategically sound and culturally resonant.
            </p>
            <p>
              At the heart of FANN is our diverse team of strategists, designers, architects, and project managers. Hailing from across the globe, our experts bring a wealth of international experience to every project, ensuring world-class standards are met with precise local execution. We are more than just designers; we are a complete design and build partner, dedicated to bringing our clients' stories to life with creativity, precision, and expert craftsmanship.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </AnimatedPage>
  );
};

export default AboutPage;
