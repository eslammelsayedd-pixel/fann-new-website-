import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isExhibitionConversionPath } from '../lib/exhibitionConversion';
import { ChevronRight } from 'lucide-react';
import { testimonials } from '../constants';

interface Breadcrumb {
  name: string;
  path: string;
}

interface ServicePageLayoutProps {
  heroImage?: string;
  heroAltText?: string;
  pageTitle: string;
  pageDescription: string;
  breadcrumbs: Breadcrumb[];
  children: React.ReactNode;
  heroAction?: { label: string; path: string } | { label: string; href: string };
  heroSecondaryAction?: { label: string; path: string };
}


const ServicePageLayout: React.FC<ServicePageLayoutProps> = ({
  heroImage,
  heroAltText,
  pageTitle,
  pageDescription,
  breadcrumbs,
  children,
  heroAction,
  heroSecondaryAction,
}) => {
  const exhibitionCTA = isExhibitionConversionPath(useLocation().pathname);
  const quoteAction = exhibitionCTA && heroAction && 'path' in heroAction && heroAction.path.startsWith('/exhibition-stand-quote') ? heroAction.path : null;
  const heroActionClass = 'inline-flex min-h-[48px] items-center justify-center rounded-full bg-fann-gold px-7 py-3 text-base font-bold text-black hover:bg-fann-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white';
  return (
    <div className="bg-fann-charcoal text-white">
      {/* Hero Section */}
      <section className="relative min-h-[60vh] py-20 flex items-center justify-center text-center text-white overflow-hidden bg-fann-charcoal">
        {heroImage && <picture>
          {heroImage.includes("?") && <source srcSet={`${heroImage}&fm=webp`} type="image/webp" />}
          {heroImage.includes("?") && <source srcSet={heroImage} type="image/jpeg" />}
          <img
            src={heroImage}
            alt={heroAltText || pageTitle}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
            loading="eager"
            width="1260"
            height="750"
          />
        </picture>}
        <div className={`relative z-10 p-4 w-full container mx-auto ${heroAction ? 'pt-20 md:pt-12' : ''}`}>
          <h1 className="text-4xl md:text-6xl font-serif font-bold leading-tight text-fann-gold drop-shadow-md">
            {pageTitle}
          </h1>
          <p className="mt-6 text-lg md:text-xl max-w-3xl mx-auto text-gray-200 drop-shadow">
            {pageDescription}
          </p>
          {heroAction && (heroSecondaryAction ? (
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {'href' in heroAction ? <a href={heroAction.href} className={heroActionClass}>{heroAction.label}</a> : <Link to={heroAction.path} className={heroActionClass}>{heroAction.label}</Link>}
              <Link to={heroSecondaryAction.path} className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/60 bg-black/40 px-6 py-3 text-base font-bold text-white hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{heroSecondaryAction.label}</Link>
            </div>
          ) : ('href' in heroAction ? <a href={heroAction.href} className={`mt-6 ${heroActionClass}`}>{heroAction.label}</a> : <Link to={heroAction.path} className={`mt-6 ${heroActionClass}`}>{heroAction.label}</Link>))}
        </div>
      </section>

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="bg-fann-charcoal-light border-b border-white/5 py-3">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <li key={crumb.path} className="flex items-center">
                {index > 0 && <ChevronRight aria-hidden="true" size={16} className="shrink-0 text-gray-500 mx-2" />}
                <Link
                  to={crumb.path}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center rounded-sm py-2 hover:text-fann-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold ${
                    index === breadcrumbs.length - 1 ? 'font-bold text-fann-gold' : 'text-gray-400'
                  }`}
                  aria-current={index === breadcrumbs.length - 1 ? 'page' : undefined}
                >
                  {crumb.name}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      {/* Main Content */}
      <div className="py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="prose prose-lg dark:prose-invert max-w-4xl mx-auto prose-h2:font-serif prose-h2:text-4xl prose-h2:text-fann-gold prose-h2:mb-4 prose-h2:mt-12 first:prose-h2:mt-0 prose-a:text-fann-gold hover:prose-a:underline prose-strong:text-fann-grey">
                 {children}
            </div>
        </div>
      </div>

       {/* Testimonials Section */}
      {testimonials.length > 0 && (<section className="py-24 bg-fann-charcoal-light border-y border-white/5 text-center">
        <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4 text-white">What Our Clients Say</h2>
        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto container px-4 sm:px-6 lg:px-8 mt-12">
            {testimonials.map((testimonial) => (
                <div key={testimonial.client} className="bg-black/20 border border-white/5 p-8 rounded-lg text-left shadow-lg">
                    <p className="italic text-gray-300 mb-6">"{testimonial.quote}"</p>
                    <p className="font-bold text-fann-gold">{testimonial.client}</p>
                    <p className="text-sm text-gray-500">{testimonial.company} ({testimonial.projectType})</p>
                </div>
            ))}
        </div>
    </section>)}

      {/* Final CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-24">
            <div className="text-center bg-gradient-to-r from-fann-gold/20 to-transparent p-1 rounded-lg border border-fann-gold/20">
                 <div className="bg-black/40 rounded-lg py-16 px-8">
                    <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4 text-white">Ready to Start Your Project?</h2>
                    <p className="max-w-2xl mx-auto text-gray-400 mb-8">Let's discuss how our expertise can elevate your brand. Contact us for a complimentary consultation and a detailed quote.</p>
                    <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
                        <Link to={quoteAction || "/book-consultation"} className="inline-flex min-h-[48px] items-center justify-center bg-fann-gold text-black font-bold py-3 px-8 rounded-full text-lg uppercase tracking-wider w-full sm:w-auto hover:bg-fann-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{quoteAction ? "Get 3 Free Stand Designs" : "Book a Consultation"}</Link>
                        <Link to="/portfolio" className="inline-flex min-h-[48px] items-center justify-center border-2 border-fann-gold text-fann-gold font-bold py-3 px-8 rounded-full text-lg uppercase tracking-wider w-full sm:w-auto hover:bg-fann-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">View Our Portfolio</Link>
                    </div>
                 </div>
            </div>
        </section>
    </div>
  );
};

export default ServicePageLayout;
