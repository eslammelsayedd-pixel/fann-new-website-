import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import contextualBuyerLinks from '../data/contextualBuyerLinks.json';

const entries = contextualBuyerLinks as Record<string, {path:string; label:string}[]>;
export default function ContextualBuyerLinks() {
  const { pathname } = useLocation();
  const links = entries[pathname.replace(/\/$/, '') || '/'];
  if (!links?.length) return null;
  return <section aria-labelledby="contextual-planning-link" className="my-10 border-t border-white/15 pt-6">
    <h2 id="contextual-planning-link" className="font-serif text-2xl mb-3">Planning a similar project?</h2>
    <p>Continue with {links.map((link,index) => <React.Fragment key={link.path}>{index > 0 ? ', or ' : ''}<Link className="underline decoration-fann-gold underline-offset-4" to={link.path}>{link.label}</Link></React.Fragment>)}.</p>
  </section>;
}
