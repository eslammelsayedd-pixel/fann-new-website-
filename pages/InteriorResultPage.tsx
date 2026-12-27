import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Sofa, Lightbulb, Sparkles, Loader2, ServerCrash, ArrowLeft } from 'lucide-react';
import AnimatedPage from '../components/AnimatedPage';
import SEO from '../components/SEO';

interface DesignConcept {
    conceptName: string;
    detailedDescription: string;
    materials: string[];
    lighting: string;
    furnitureStyle: string[];
}

interface GeneratedDesign {
    designConcept: DesignConcept;
    image: string; // base64
    isFallback?: boolean;
}

const InfoCard = ({ icon: Icon, title, items }: { icon: React.ElementType, title: string, items: string[] | string }) => (
    <div className="bg-white/5 p-6 rounded-lg border border-white/10">
        <div className="flex items-center gap-3 mb-3">
            <Icon className="w-6 h-6 text-fann-gold" />
            <h3 className="text-xl font-serif font-bold text-white">{title}</h3>
        </div>
        {Array.isArray(items) ? (
            <ul className="space-y-2 list-disc list-inside text-gray-300">
                {items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
        ) : (
            <p className="text-gray-300">{items}</p>
        )}
    </div>
);

const InteriorResultPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { formData } = location.state || {};

    const [design, setDesign] = useState<GeneratedDesign | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [generationAttempt, setGenerationAttempt] = useState(0);

    useEffect(() => {
        if (!formData) {
            navigate('/fann-studio/interior');
            return;
        }

        const generateDesign = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await fetch('/api/generate-interior-design', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData),
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to generate design.');
                }
                
                const data: GeneratedDesign = await response.json();
                setDesign(data);
            } catch (e: any) {
                setError(e.message);
            } finally {
                setIsLoading(false);
            }
        };

        generateDesign();
    }, [formData, navigate, generationAttempt]);

    return (
        <AnimatedPage>
            <SEO
                noindex
                title={isLoading ? "Generating Your Interior Concept..." : design?.designConcept.conceptName || "Interior Concept"}
                description="Your bespoke interior design concept from FANN Studio."
            />
            <div className="min-h-screen bg-fann-charcoal pt-32 pb-20 text-white">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
                    <Link to="/fann-studio/interior" className="flex items-center gap-2 text-fann-gold mb-8 font-semibold hover:underline">
                        <ArrowLeft size={16} /> Back to Brief
                    </Link>
                    
                    <AnimatePresence mode="wait">
                        {isLoading && (
                            <motion.div key="loader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-20">
                                <Loader2 className="w-16 h-16 text-fann-gold animate-spin mx-auto" />
                                <h1 className="text-4xl font-serif mt-6">Generating Your Vision...</h1>
                                <p className="text-gray-400 mt-2">A custom concept may take a few minutes. Please keep this page open.</p>
                            </motion.div>
                        )}

                        {error && (
                            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-20 bg-red-900/20 border border-red-500 rounded-lg">
                                 <ServerCrash className="w-16 h-16 text-red-400 mx-auto" />
                                <h1 className="text-4xl font-serif mt-6 text-red-300">An Error Occurred</h1>
                                <p className="text-red-300/80 mt-2 max-w-2xl mx-auto">{error}</p>
                                <p className="text-sm mt-3">Your brief has been received. Retry without resubmitting your contact details.</p>
                                <button type="button" onClick={()=>setGenerationAttempt(n=>n+1)} className="mt-5 p-3 rounded border border-fann-gold text-fann-gold">Retry design generation</button>
                                <a className="block mt-4 underline" href="https://wa.me/971505667502">Contact FANN on WhatsApp</a>
                            </motion.div>
                        )}
                        
                        {design && !isLoading && (
                            <motion.div key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                                <div className="text-center mb-12">
                                    <h1 className="text-5xl font-serif font-bold text-fann-gold mb-2">{design.designConcept.conceptName}</h1>
                                    <p className="text-xl text-gray-300">Your FANN-generated concept visual for {formData.projectName}</p>
                                </div>
                                <div className="bg-black/50 p-2 rounded-lg shadow-2xl mb-12 border border-white/10 relative">
                                    {design.image ? <img
                                        src={design.image.startsWith('data:') || design.image.startsWith('http') || design.image.startsWith('/') ? design.image : `data:image/jpeg;base64,${design.image}`}
                                        alt={design.designConcept.conceptName} 
                                        className="w-full rounded-md bg-white/5 animate-pulse opacity-0 transition-opacity duration-500"
                                                    onLoad={(e) => e.currentTarget.classList.remove('opacity-0', 'animate-pulse')} 
                                        width="1136"
                                        height="639"
                                        loading="lazy"
                                    /> : <div className="p-16 text-center text-gray-300">Live concept image unavailable. The text below is a concept only, not a verified rendering.</div>}
                                        {design.isFallback && (
                                            <div className="absolute top-2 left-2 bg-black/85 text-amber-400 text-xs font-bold px-3 py-2 border border-amber-500/40 max-w-xs">
                                                Portfolio example shown - live concept image unavailable. The design text is generated for you; the photo is a real FANN project, not this design.
                                            </div>
                                        )}
                                </div>
                                
                                <div className="max-w-4xl mx-auto text-center mb-12">
                                     <h2 className="text-3xl font-serif text-white mb-4">Concept Overview</h2>
                                     <p className="text-lg text-gray-300 leading-relaxed">{design.designConcept.detailedDescription}</p>
                                </div>
                                
                                <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8">
                                    <InfoCard icon={Palette} title="Key Materials" items={design.designConcept.materials} />
                                    <InfoCard icon={Lightbulb} title="Lighting Strategy" items={design.designConcept.lighting} />
                                    <InfoCard icon={Sparkles} title="Key Features" items={formData.features} />
                                    <InfoCard icon={Sofa} title="Furniture Style" items={design.designConcept.furnitureStyle} />
                                </div>

                                <div className="mt-16 text-center bg-fann-charcoal-light p-8 rounded-lg border border-white/10">
                                    <h2 className="text-3xl font-serif font-bold text-fann-gold">Ready for the Next Step?</h2>
                                    <p className="max-w-2xl mx-auto text-gray-300 my-4">Our expert team is ready to turn this concept into reality. Contact us for a detailed proposal and pricing.</p>
                                    <Link to="/contact">
                                        <motion.button 
                                            whileHover={{ scale: 1.05, y: -2 }}
                                            whileTap={{ scale: 0.95 }}
                                            className="btn-gold text-lg uppercase tracking-wider"
                                        >
                                            Get a Quote
                                        </motion.button>
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </AnimatedPage>
    );
};

export default InteriorResultPage;
