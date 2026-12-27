import { submitLead } from '../lib/submitLead';
import { validateLeadPhone, isWorkEmail, WORK_EMAIL_ERROR } from '../lib/leadValidation';
import PhoneInput from '../components/PhoneInput';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, PenTool, Palette, Sparkles, SlidersHorizontal, Square, Check, ArrowLeft, ArrowRight, Building2, User, Mail, Phone, MapPin, AlertTriangle } from 'lucide-react';
import AnimatedPage from '../components/AnimatedPage';
import SEO from '../components/SEO';

const spaceTypes = ['Corporate Office', 'Luxury Retail', 'Private Villa', 'Hospitality Lounge', 'Restaurant / Cafe', 'Showroom'];
const designStyles = ['Contemporary Luxury', 'Modern Industrial', 'Scandinavian (Scandi)', 'Classic & Ornate', 'Biophilic & Natural', 'Minimalist Zen'];
const featureOptions = ['Open-plan Workspace', 'Executive Offices', 'Client Reception Area', 'Custom Joinery', 'Feature Lighting', 'Living Green Wall', 'Breakout Zones'];

const steps = [
    { id: 1, title: 'Basics' },
    { id: 2, title: 'Space' },
    { id: 3, title: 'Style' },
    { id: 4, title: 'Features' }
];

const StepIndicator: React.FC<{ currentStep: number; totalSteps: number }> = ({ currentStep, totalSteps }) => (
    <div className="mb-12 relative px-4">
        <div className="flex justify-between items-center relative z-10">
            {steps.map((step, index) => {
                const isActive = step.id === currentStep;
                const isCompleted = step.id < currentStep;
                
                return (
                    <div key={step.id} className="flex flex-col items-center">
                        <motion.div 
                            initial={false}
                            animate={{
                                backgroundColor: isActive ? '#D4AF76' : isCompleted ? '#2D767F' : '#1a1a1a',
                                borderColor: isActive ? '#D4AF76' : isCompleted ? '#2D767F' : '#333333',
                                color: isActive || isCompleted ? '#1a1a1a' : '#A99E96',
                                scale: isActive ? 1.2 : 1
                            }}
                            className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-lg`}
                        >
                            {isCompleted ? <Check size={18} className="text-white" /> : step.id}
                        </motion.div>
                        <span className={`text-xs mt-3 font-bold tracking-widest uppercase ${isActive ? 'text-fann-gold' : isCompleted ? 'text-fann-accent-teal' : 'text-gray-600'}`}>
                            {step.title}
                        </span>
                    </div>
                );
            })}
        </div>
        {/* Connecting Line */}
        <div className="absolute top-5 left-0 w-full h-1 bg-gray-800 -z-0 transform -translate-y-1/2 px-8">
             <div className="h-full bg-gray-700 w-full rounded-full overflow-hidden">
                <motion.div 
                    className="h-full bg-gradient-to-r from-fann-accent-teal to-fann-gold" 
                    initial={{ width: '0%' }}
                    animate={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                />
            </div>
        </div>
    </div>
);

const OptionCard: React.FC<{ label: string; isSelected: boolean; onClick: () => void; }> = ({ label, isSelected, onClick }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        type="button"
        onClick={onClick}
        className={`relative p-5 rounded-2xl border-2 text-left transition-all duration-300 group overflow-hidden w-full ${
            isSelected 
            ? 'border-fann-gold bg-fann-gold/10 shadow-[0_0_20px_rgba(212,175,118,0.2)]' 
            : 'border-white/5 bg-white/5 hover:border-fann-gold/30 hover:bg-white/10'
        }`}
    >
        <div className="flex items-center justify-between z-10 relative">
            <span className={`font-semibold text-lg ${isSelected ? 'text-fann-gold' : 'text-gray-300 group-hover:text-white'}`}>{label}</span>
            {isSelected && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={20} className="text-fann-gold" /></motion.div>}
        </div>
    </motion.button>
);

const InputField: React.FC<{ label: string; icon: React.ReactNode; type?: string; name: string; value: string | number; onChange: (e: any) => void; placeholder?: string; required?: boolean }> = ({ label, icon, type = "text", name, value, onChange, placeholder, required }) => (
    <div className="space-y-2">
        <label className="text-sm font-bold text-fann-gold ml-1 uppercase tracking-wider">{label}</label>
        <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-fann-gold transition-colors">
                {icon}
            </div>
            <input 
                type={type} 
                name={name} 
                placeholder={placeholder} 
                value={value} 
                onChange={onChange} 
                required={required} 
                className="w-full bg-fann-charcoal-light border border-white/10 rounded-xl pl-12 pr-4 py-4 focus:outline-none focus:border-fann-gold focus:ring-1 focus:ring-fann-gold transition-all text-base text-white placeholder-gray-600 shadow-inner" 
            />
        </div>
    </div>
);

const InteriorStudioPage: React.FC = () => {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
        projectName: '',
        clientName: '',
        email: '',
        phone: '',
        spaceArea: 150,
        brief: '',
        spaceType: 'Corporate Office',
        location: '',
        style: 'Contemporary Luxury',
        features: [] as string[],
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: parseFloat(e.target.value) });
    };

    const handleOptionClick = (field: 'spaceType' | 'style', value: string) => {
        setFormData({ ...formData, [field]: value });
    };
    
    const handleFeatureChange = (feature: string) => {
        setFormData(prev => {
            const newFeatures = prev.features.includes(feature)
                ? prev.features.filter(f => f !== feature)
                : [...prev.features, feature];
            return { ...prev, features: newFeatures };
        });
    };

    const nextStep = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        if (currentStep === 1) {
             if (!formData.projectName || !formData.clientName) return;
        }
        if (currentStep === 2 && (!Number.isFinite(formData.spaceArea) || formData.spaceArea<=0)) { alert("Enter a positive floor area."); return; }
        setCurrentStep(prev => Math.min(prev + 1, steps.length));
    };

    const prevStep = () => {
        setCurrentStep(prev => Math.max(prev - 1, 1));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const phoneError = validateLeadPhone(formData.phone, (formData as any).phoneCountry || 'AE');
        if (phoneError) { alert(phoneError); return; }
        if (!formData.email) { alert('Email is required.'); return; }
        if (!isWorkEmail(formData.email)) { alert(WORK_EMAIL_ERROR); return; }
        try {
            await submitLead({ formType: 'Interior Studio design request', name: formData.clientName, email: formData.email, phone: formData.phone, message: formData.projectName, details: { ...formData } });
        } catch (err: any) {
            alert(err?.message || 'Sorry, we could not send your request. Please WhatsApp us on +971 50 566 7502.');
            return;
        }
        navigate('/fann-studio/interior/result', { 
            state: { formData } 
        });
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 1: // Basics
                return (
                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                         <div className="text-center mb-8">
                            <h2 className="text-3xl font-serif font-bold text-white mb-2">Project Brief</h2>
                            <p className="text-gray-400">Let's outline your vision.</p>
                        </div>
                        <div className="grid md:grid-cols-2 gap-6">
                            <InputField label="Project Name" icon={<FileText size={20}/>} name="projectName" value={formData.projectName} onChange={handleInputChange} required placeholder="e.g. Downtown HQ" />
                            <InputField label="Client Name" icon={<User size={20}/>} name="clientName" value={formData.clientName} onChange={handleInputChange} required placeholder="Your Name or Company" />
                            <InputField label="Email" icon={<Mail size={20}/>} type="email" name="email" value={formData.email} onChange={handleInputChange} required placeholder="email@domain.com" />
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-fann-gold ml-1 uppercase tracking-wider">Phone</label>
                                <PhoneInput name="phone" value={formData.phone} onChange={handleInputChange} onCountryChange={c => setFormData((prev: any) => ({ ...prev, phoneCountry: c }))} className="w-full bg-black/30 border border-white/10 rounded-xl py-4 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-fann-gold transition-colors" />
                            </div>
                        </div>
                    </div>
                );
            case 2: // Space
                return (
                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                         <div className="text-center mb-8">
                            <h2 className="text-3xl font-serif font-bold text-white mb-2">Space Definition</h2>
                            <p className="text-gray-400">Dimensions and function.</p>
                        </div>

                        <div className="mb-6">
                             <InputField label="Property Location" icon={<MapPin size={20}/>} name="location" value={formData.location} onChange={handleInputChange} required placeholder="e.g. DIFC, Dubai" />
                        </div>

                        <div className="bg-fann-charcoal-light p-6 rounded-2xl border border-white/10 mb-8">
                            <div className="flex justify-between items-center mb-4">
                                <span className="font-bold text-lg text-white flex items-center gap-2"><Square size={20} className="text-fann-gold"/> Total Area</span>
                                <span className="text-fann-gold font-mono bg-fann-gold/10 px-3 py-1 rounded-lg border border-fann-gold/20">
                                    {formData.spaceArea} sqm
                                </span>
                            </div>
                            <input type="number" aria-label="Total area in square metres" name="spaceArea" min="1" max="100000" step="0.1" value={formData.spaceArea} onChange={handleSliderChange} className="w-full bg-black border border-white/20 rounded p-2 text-white" />
                             <p className="text-xs text-gray-400 mt-2">Enter the actual area. Include room geometry and openings below.</p>
                        </div>

                        <div>
                            <label htmlFor="interior-brief" className="text-sm font-bold text-fann-gold ml-1 uppercase tracking-wider mb-3 block">Room geometry and project brief</label>
                            <textarea id="interior-brief" name="brief" value={formData.brief} onChange={e=>setFormData(prev=>({...prev,brief:e.target.value}))} rows={5} maxLength={3000} className="w-full bg-black/30 border border-white/20 rounded p-3 text-white" placeholder="Room width/depth/ceiling height, fixed entrance, windows, columns, partitions, furniture count, colours, and style. Only enter verified dimensions." />
                        </div>
                         <div>
                            <label className="text-sm font-bold text-fann-gold ml-1 uppercase tracking-wider mb-3 block">Space Type</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {spaceTypes.map(type => (
                                    <OptionCard 
                                        key={type} 
                                        label={type} 
                                        isSelected={formData.spaceType === type} 
                                        onClick={() => handleOptionClick('spaceType', type)} 
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                );
            case 3: // Style
                 return (
                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-serif font-bold text-white mb-2">Interior Style</h2>
                            <p className="text-gray-400">Select the aesthetic direction.</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {designStyles.map(style => (
                                <OptionCard 
                                    key={style} 
                                    label={style} 
                                    isSelected={formData.style === style} 
                                    onClick={() => handleOptionClick('style', style)} 
                                />
                            ))}
                        </div>
                    </div>
                );
            case 4: // Features
                return (
                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-serif font-bold text-white mb-2">Key Functionality</h2>
                            <p className="text-gray-400">What elements are essential?</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {featureOptions.map(feature => (
                                <OptionCard 
                                    key={feature} 
                                    label={feature} 
                                    isSelected={formData.features.includes(feature)} 
                                    onClick={() => handleFeatureChange(feature)} 
                                />
                            ))}
                        </div>
                         <div className="bg-fann-charcoal-light p-6 rounded-2xl border border-white/10 mt-8">
                            <h4 className="text-fann-gold font-bold mb-4 flex items-center gap-2 text-lg uppercase tracking-wider"><SlidersHorizontal size={20}/> Brief Summary</h4>
                            <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-300">
                                <div className="p-3 bg-white/5 rounded-lg"><strong>Project:</strong> {formData.projectName}</div>
                                <div className="p-3 bg-white/5 rounded-lg"><strong>Type:</strong> {formData.spaceType}</div>
                                <div className="p-3 bg-white/5 rounded-lg"><strong>Area:</strong> {formData.spaceArea} sqm</div>
                                <div className="p-3 bg-white/5 rounded-lg"><strong>Style:</strong> {formData.style}</div>
                            </div>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <AnimatedPage>
            <SEO
                title="Interior Design Studio | FANN"
                description="Visualize your interior space with our guided design brief."
            />
            <div className="min-h-screen bg-[#050505] pt-32 pb-20 text-white selection:bg-fann-gold selection:text-black">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
                    <div className="text-center mb-12">
                         <div className="inline-flex items-center justify-center p-4 bg-gradient-to-br from-fann-gold to-yellow-600 rounded-2xl mb-6 shadow-lg shadow-fann-gold/20 transform rotate-3">
                            <PenTool className="h-10 w-10 text-black" />
                        </div>
                        <h1 className="text-5xl md:text-6xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-500 mb-4">Interior Designer</h1>
                        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-6">Transform your space with a few simple clicks.</p>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-fann-gold/10 border border-fann-gold/20 text-fann-gold/80 text-xs font-semibold">
                            <AlertTriangle size={14} />
                            <span>Beta Preview: Generated visuals are for concept exploration.</span>
                        </div>
                    </div>

                    <div className="bg-[#0A0A0A] border border-white/5 p-6 sm:p-12 rounded-3xl md:rounded-[2.5rem] shadow-2xl relative overflow-hidden">
                         <div className="absolute -top-40 -right-40 w-96 h-96 bg-fann-gold/5 rounded-full blur-[100px] pointer-events-none"></div>
                         <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-fann-accent-teal/10 rounded-full blur-[100px] pointer-events-none"></div>

                        <StepIndicator currentStep={currentStep} totalSteps={steps.length} />

                        <form onSubmit={handleSubmit} className="relative z-10 min-h-[400px] flex flex-col justify-between">
                            
                            {renderStepContent()}

                             <div className="flex justify-between items-center mt-12 pt-8 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={prevStep}
                                    disabled={currentStep === 1}
                                    className={`flex items-center gap-2 font-bold px-6 py-3 rounded-full transition-all ${currentStep === 1 ? 'opacity-0 pointer-events-none' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                                >
                                    <ArrowLeft size={20} /> Back
                                </button>

                                {currentStep < steps.length ? (
                                    <button
                                        type="button"
                                        onClick={nextStep}
                                        className="flex items-center gap-3 bg-fann-gold text-black font-bold py-4 px-10 rounded-full hover:bg-white transition-all shadow-lg shadow-fann-gold/20 hover:scale-105"
                                    >
                                        Next Step <ArrowRight size={20} />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        className="flex items-center gap-3 bg-gradient-to-r from-fann-gold to-[#bfa172] text-black font-bold py-4 px-12 rounded-full hover:shadow-[0_0_40px_rgba(212,175,118,0.4)] transition-all transform hover:-translate-y-1"
                                    >
                                        <Sparkles size={20} /> Generate My Concept
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AnimatedPage>
    );
};

export default InteriorStudioPage;
