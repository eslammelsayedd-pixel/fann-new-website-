import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EXHIBITION_QUOTE_PATH, isExhibitionConversionPath } from '../lib/exhibitionConversion';
import { Phone, FileText } from 'lucide-react';

const track = (label: string) => {
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event: 'cta_click', cta_label: label, cta_location: 'mobile_action_bar' });
};

// Mobile dock: 22% call, 42% quote, 18% chat, 18% WhatsApp. The two independent chat controls occupy only the reserved final columns.
const MobileActionBar: React.FC = () => {
  const exhibitionCTA = isExhibitionConversionPath(useLocation().pathname);
  return (
  <div className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-[22%_42%_18%_18%] bg-fann-charcoal/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
    <a href="tel:+971505667502" onClick={() => track('call')} className="flex items-center justify-center gap-1 h-[52px] text-[11px] font-semibold text-white">
      <Phone size={16} className="text-fann-gold" /> Call us
    </a>
    <Link to={exhibitionCTA ? EXHIBITION_QUOTE_PATH : "/book-consultation"} onClick={() => track(exhibitionCTA ? 'get_free_designs' : 'get_quote')} className="flex items-center justify-center gap-1 h-[52px] text-[11px] font-bold uppercase tracking-normal whitespace-nowrap bg-fann-gold text-black">
      <FileText size={16} /> {exhibitionCTA ? "3 Free Designs" : "Get a quote"}
    </Link>
  </div>
  );
};

export default MobileActionBar;
