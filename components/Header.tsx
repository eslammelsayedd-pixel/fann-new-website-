import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { navLinks } from '../constants';
import { Menu, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from './ThemeToggle';
import { EXHIBITION_QUOTE_PATH, isExhibitionConversionPath } from '../lib/exhibitionConversion';

const Header: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    const mobileMenu = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const isAdsLanding = location.pathname === EXHIBITION_QUOTE_PATH;
    const exhibitionCTA = isExhibitionConversionPath(location.pathname);
    const primaryPath = isAdsLanding ? '#brief' : exhibitionCTA ? EXHIBITION_QUOTE_PATH : '/contact';
    const primaryLabel = exhibitionCTA ? '3 Free Designs' : 'Start Project';

    useEffect(() => { setIsOpen(false); setOpenDropdown(null); }, [location.pathname]);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const frame = requestAnimationFrame(() => mobileMenu.current?.querySelector<HTMLAnchorElement>('a[href]')?.focus());
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); setIsOpen(false); menuButton.current?.focus(); }
            if (event.key !== 'Tab') return;
            const controls = [menuButton.current, ...Array.from(mobileMenu.current?.querySelectorAll<HTMLElement>('a[href], button') || [])].filter(Boolean) as HTMLElement[];
            const first = controls[0], last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        };
        const closeOnDesktop = () => { if (window.innerWidth >= 1024) setIsOpen(false); };
        document.addEventListener('keydown', handleKey);
        window.addEventListener('resize', closeOnDesktop);
        return () => { cancelAnimationFrame(frame); document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', handleKey); window.removeEventListener('resize', closeOnDesktop); };
    }, [isOpen]);

    // Mobile: solid background, no backdrop-blur. iOS Safari can drop a fixed
    // header that carries backdrop-filter during momentum scroll, which made the
    // hamburger unreachable mid-page. Blur stays desktop-only. No transform
    // on the header: the mobile menu overlay is a fixed element inside it.
    const headerClasses = scrolled
        ? 'bg-fann-charcoal border-b border-white/5 py-4 lg:bg-fann-charcoal/90 lg:backdrop-blur-md'
        : 'bg-transparent py-6';

    return (
        <header 
            className={`fixed top-0 left-0 right-0 z-50 duration-500 ${isAdsLanding ? 'ads-landing-header transition-all bg-[#111] border-b border-white/10 py-4' : `transition-[padding] lg:transition-all ${headerClasses}`}`}
        >
            <div className="container mx-auto flex items-center justify-between">
                {/* LOGO */}
                <Link to="/" className="flex items-center z-50 hover-trigger group">
                    <span className={isAdsLanding ? "font-serif font-bold text-4xl tracking-[0.2em] text-[#f5e8bf] drop-shadow-sm" : "font-serif font-bold text-4xl tracking-[0.2em] fann-brand-wordmark drop-shadow-sm group-hover:drop-shadow-[0_0_15px_rgba(201,169,98,0.6)] transition-all duration-500"}>
                        FANN
                    </span>
                </Link>

                {/* DESKTOP NAVIGATION */}
                <nav className="hidden lg:flex items-center space-x-6 xl:space-x-10">
                    {navLinks.map((link) => (
                        <div key={link.name} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpenDropdown(null); }} onKeyDown={(event) => { if (event.key === 'Escape') { setOpenDropdown(null); (event.currentTarget.querySelector('button') as HTMLButtonElement)?.focus(); } }} className={`relative group h-full ${link.name === 'FANN Studio' ? 'lg:border-l lg:border-white/20 lg:pl-4 xl:pl-8' : ''}`}>
                            {link.children ? (
                                <button
                                    type="button"
                                    aria-expanded={openDropdown === link.name}
                                    aria-controls={'desktop-nav-' + link.name.toLowerCase().replace(/\s+/g, '-')}
                                    onClick={() => setOpenDropdown(openDropdown === link.name ? null : link.name)}
                                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold text-xs font-semibold uppercase tracking-widest text-gray-300 hover:text-fann-gold transition-colors py-2 hover-trigger"
                                >
                                    {link.name}
                                    <ChevronDown size={10} className="opacity-70" />
                                </button>
                            ) : (
                                <NavLink
                                    to={link.path!}
                                    className={({ isActive }) => `inline-flex min-h-[44px] min-w-[44px] items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fann-gold text-xs font-semibold uppercase tracking-widest transition-colors relative link-underline hover-trigger ${
                                        isActive ? 'text-fann-gold' : 'text-gray-300 hover:text-white'
                                    }`}
                                >
                                    {link.name}
                                </NavLink>
                            )}
                            
                            {/* Dropdown */}
                            {link.children && (
                                <div hidden={openDropdown !== link.name} id={'desktop-nav-' + link.name.toLowerCase().replace(/\s+/g, '-')} className={`absolute top-full left-1/2 -translate-x-1/2 pt-6 transition-all duration-300 ${openDropdown === link.name ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                                    <div className="bg-fann-charcoal border border-white/10 p-4 min-w-[200px] shadow-2xl rounded-sm">
                                        {link.children.map(child => (
                                            <NavLink
                                                key={child.name}
                                                to={child.path}
                                                className="flex min-h-[44px] items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-400 hover:text-fann-gold hover:bg-white/5 transition-colors hover-trigger"
                                            >
                                                {child.name}
                                            </NavLink>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                {/* RIGHT ACTIONS */}
                <div className="hidden lg:flex items-center gap-4 xl:gap-6">
                    <ThemeToggle />
                    <a href="tel:+971505667502" dir="ltr" className="inline-flex min-h-[44px] items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold text-xs font-semibold text-fann-gold hover:text-white transition-colors whitespace-nowrap" aria-label="Call FANN at +971 50 566 7502">+971 50 566 7502</a>
                    {isAdsLanding ? <a href="#brief" className="btn-gold hover-trigger inline-flex min-h-[48px] items-center justify-center whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{primaryLabel}</a> : <Link to={primaryPath} className="btn-gold hover-trigger inline-flex min-h-[48px] items-center justify-center whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{primaryLabel}</Link>}
                </div>

                {/* MOBILE TOGGLE */}
                <div className="lg:hidden flex items-center gap-4 z-50">
                    <ThemeToggle />
                    <a href="tel:+971505667502" className="text-fann-gold p-2" aria-label="Call FANN at +971 50 566 7502"><span className="sr-only">+971 50 566 7502</span><span aria-hidden="true">Call</span></a>
                    <button 
                        ref={menuButton}
                        type="button"
                        aria-controls="mobile-navigation"
                        onClick={() => setIsOpen(!isOpen)} 
                        aria-label={isOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={isOpen}
                        className="text-white p-2 min-h-[44px] min-w-[44px] rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold hover:text-fann-gold transition-colors"
                    >
                        {isOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>
            
            {/* MOBILE MENU */}
            <AnimatePresence>
            {isOpen && (
                <motion.div ref={mobileMenu} id="mobile-navigation"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="fixed inset-0 bg-fann-charcoal z-40 pt-24 px-6 overflow-y-auto"
                >
                    <nav className="flex flex-col space-y-6">
                        {navLinks.map((link) => (
                             <div key={link.name} className={link.name === 'FANN Studio' ? 'border-t border-white/20 pt-6' : ''}>
                                {link.children ? (
                                    <div className="space-y-4">
                                        <div className="text-sm font-bold text-gray-500 uppercase tracking-widest border-b border-white/10 pb-2">{link.name}</div>
                                        <div className="pl-4 space-y-4 border-l border-white/10">
                                            {link.children.map(child => (
                                                <NavLink
                                                    key={child.name}
                                                    to={child.path}
                                                    onClick={() => setIsOpen(false)}
                                                    className="flex min-h-[44px] items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold text-lg font-medium text-white hover:text-fann-gold"
                                                >
                                                    {child.name}
                                                </NavLink>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <NavLink
                                        to={link.path!}
                                        onClick={() => setIsOpen(false)}
                                        className="flex min-h-[44px] items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-fann-gold text-2xl font-serif text-white hover:text-fann-gold"
                                    >
                                        {link.name}
                                    </NavLink>
                                )}
                            </div>
                        ))}
                        <div className="pt-8 mt-8 border-t border-white/10">
                            {isAdsLanding ? <a href="#brief" onClick={() => setIsOpen(false)} className="block w-full btn-gold text-center">Get 3 Free Stand Designs</a> : <Link to={primaryPath} onClick={() => setIsOpen(false)} className="block w-full btn-gold text-center">
                                {exhibitionCTA ? 'Get 3 Free Stand Designs' : 'Contact Us'}
                            </Link>}
                        </div>
                    </nav>
                </motion.div>
            )}
            </AnimatePresence>
        </header>
    );
};

export default Header;
