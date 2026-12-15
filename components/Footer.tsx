import React from 'react';
import { Link } from 'react-router-dom';
import OpenAIConsent from './OpenAIConsent';
import { Facebook, Instagram, Linkedin } from 'lucide-react';

const QuoraIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M11.53 16.22c-.29-.13-.56-.29-.81-.48-.25-.19-.45-.4-.62-.63-.17-.23-.25-.48-.25-.75 0-.39.14-.7.42-.93.28-.23.66-.34 1.14-.34.42 0 .76.08 1.02.25.26.17.39.41.39.72 0 .19-.05.37-.15.53-.1.16-.26.3-.46.42-.2.12-.45.22-.75.3.53.31.91.74 1.14 1.27.23.53.34 1.13.34 1.8 0 .79-.23 1.48-.7 2.06s-1.09.88-1.87.88c-.73 0-1.35-.25-1.87-.75-.52-.5-.78-1.12-.78-1.85 0-.71.13-1.34.4-1.89.26-.55.67-.97 1.23-1.27M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10C22 6.48 17.52 2 12 2zm0 18c-4.41 0-8 3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm2.57-2.89c-.21.19-.47.29-.78.29-.3 0-.56-.09-.78-.28-.22-.19-.33-.44-.33-.75s.12-.57.35-.77.55-.3.94-.3c.06 0 .12 0 .18 0 .19.25.33.5.41.76.11.39.07.69.01.99z"/>
    </svg>
);


const Footer: React.FC = () => {
  return (
    <footer className="bg-fann-charcoal text-fann-grey-muted py-12 border-t border-white/5">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-12 lg:col-span-4">
            <h3 className="text-2xl font-serif font-bold text-fann-gold mb-4">FANN</h3>
            <p className="text-sm text-fann-grey-muted">Exhibition stands, event builds and interior fit-out — designed and built by our own team in our workshop in Umm Al Quwain. 200+ projects delivered across the UAE.</p>
          </div>
          <div className="md:col-span-6 lg:col-span-2">
            <h4 className="font-bold text-fann-grey uppercase tracking-wider mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm text-fann-grey-muted">
              <li><Link to="/about" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">About FANN</Link></li>
              <li><Link to="/how-to-choose-exhibition-stand-builder-dubai" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Choosing a Stand Builder</Link></li>
              <li><Link to="/our-workshop" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Our Workshop</Link></li>
              <li><Link to="/portfolio" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Portfolio</Link></li>
              <li><Link to="/services" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Services</Link></li>
              <li><Link to="/fit-out-dubai" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Commercial Fit-Out</Link></li>
              <li><Link to="/contact" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div className="md:col-span-6 lg:col-span-3">
            <h4 className="font-bold text-fann-grey uppercase tracking-wider mb-4">Free Resources</h4>
            <ul className="space-y-2 text-sm text-fann-grey-muted">
              <li><Link to="/resources/exhibition-guide" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Exhibition Success Guide</Link></li>
              <li><Link to="/resources/cost-calculator" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">Stand Cost Calculator</Link></li>
              <li><Link to="/book-consultation" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors font-bold text-fann-gold">Book Free Consultation</Link></li>
            </ul>
          </div>
          <div className="md:col-span-12 lg:col-span-3">
            <h4 className="font-bold text-fann-grey uppercase tracking-wider mb-4">Contact Us</h4>
            <ul className="space-y-2 text-sm text-fann-grey-muted">
              <li><a href="mailto:sales@fann.ae" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">sales@fann.ae</a></li>
              <li><a href="tel:+971505667502" className="inline-flex items-center min-h-[44px] hover:text-fann-gold transition-colors">+971 50 566 7502</a></li>
              <li className="font-semibold mt-2 pt-2 border-t border-white/10">Office:</li>
              <li>Office No. 508, Dusseldorf Business Center, Al Barsha, Dubai, UAE</li>
            </ul>
            <div className="flex flex-wrap gap-2 text-fann-grey-muted mt-4">
              <a href="https://www.facebook.com/fannuae/" aria-label="FANN on Facebook (opens in a new tab)" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm hover:text-fann-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold"><Facebook aria-hidden="true" size={20} /></a>
              <a href="https://www.instagram.com/fann_uae/" aria-label="FANN on Instagram (opens in a new tab)" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm hover:text-fann-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold"><Instagram aria-hidden="true" size={20} /></a>
              <a href="https://www.linkedin.com/company/fann-uae/" aria-label="FANN on LinkedIn (opens in a new tab)" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm hover:text-fann-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold"><Linkedin aria-hidden="true" size={20} /></a>
              <a href="https://fannae.quora.com/" aria-label="FANN on Quora (opens in a new tab)" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm hover:text-fann-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold"><QuoraIcon aria-hidden="true" width={20} height={20} /></a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 mt-8 pt-6 text-center text-sm text-fann-grey-muted">
          <p>&copy; {new Date().getFullYear()} FANN. All Rights Reserved. | <Link to="/privacy-policy" className="inline-flex items-center min-h-[44px] hover:text-fann-gold rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold">Privacy Policy</Link></p>
          <OpenAIConsent />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
