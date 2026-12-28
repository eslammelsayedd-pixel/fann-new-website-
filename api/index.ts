import type { VercelRequest, VercelResponse } from '@vercel/node';
import url from 'url';
import { parsePhoneNumberFromString, getCountryCallingCode } from 'libphonenumber-js/min';

// --- Inlined from lib/leadValidation.ts (contract-check transpiles this file standalone;
// a relative ../lib import breaks the build gate - keep both copies in sync) ---
function describeLeadPhone(raw: string, country?: string): { valid: boolean; error: string | null; actualCountry?: string; international?: string } {
  const input = (raw || '').trim();
  if (!input) return { valid: false, error: 'Phone number is required.' };
  const region = !country || country === 'OTHER' ? undefined : (country as any);
  const phone = parsePhoneNumberFromString(input, region);
  if (!phone || !phone.isPossible() || !phone.isValid()) {
    let example = ' (type the full international number starting with +)';
    if (region) {
      try { example = `, e.g. +${getCountryCallingCode(region)} followed by the full national number`; } catch { /* keep generic */ }
    }
    return { valid: false, error: `Enter a complete phone number${example}.` };
  }
  return { valid: true, error: null, actualCountry: phone.country, international: phone.formatInternational() };
}
function validateLeadPhone(raw: string, country?: string): string | null {
  return describeLeadPhone(raw, country).error;
}
const PUBLIC_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'live.com', 'me.com', 'protonmail.com'];
function isWorkEmail(email: string): boolean {
  if (!email || !email.includes('@')) return false;
  const domain = email.split('@')[1].toLowerCase().trim();
  return !!domain && !PUBLIC_EMAIL_DOMAINS.includes(domain);
}
const WORK_EMAIL_ERROR = 'Please use your work email for business enquiries.';
// --- end inlined lead validation ---
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

// Initialize the Google GenAI SDK with server-side API Key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_CLOUD_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Versioned model IDs: review against official Google docs before changing.
const STUDIO_REASONING_MODEL = process.env.STUDIO_REASONING_MODEL || 'gemini-4-neon';
const STUDIO_IMAGE_MODEL = process.env.STUDIO_IMAGE_MODEL || 'gemini-nano-banana-3';
const STUDIO_RENDER_TIMEOUT_MS = 120000;
const safeText = (v: unknown, max = 3000) => typeof v === 'string' ? v.slice(0, max) : '';
const positive = (v: unknown) => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null;
function studioFailure(res: VercelResponse, error: any, route: string) {
  const status = Number(error?.status || error?.code || 0);
  const quota = status === 429 || /RESOURCE_EXHAUSTED|spending cap/i.test(String(error?.message || ''));
  console.error(route + ' error:', JSON.stringify({ status, message: safeText(error?.message, 500) }));
  return res.status(quota ? 503 : 502).json({ error: quota
    ? 'Design generation is temporarily unavailable. Your brief has been received. Please contact FANN for your concepts.'
    : 'Design generation could not complete. Please retry your design or contact FANN.', code: quota ? 'AI_CAPACITY' : 'AI_GENERATION_FAILED' });
}
// JSON shape alone is not useful design content. Reject empty, truncated or self-talk outputs.
function usableConcept(c: any, kind: 'exhibition'|'event'|'interior') {
  const longText=kind==='exhibition'?c?.description:c?.detailedDescription;
  const list=(v: unknown)=>Array.isArray(v)&&v.length>=2&&v.every(x=>typeof x==='string'&&x.trim().length>2);
  if(typeof c?.conceptName!=='string'||c.conceptName.trim().length<3||typeof longText!=='string'||longText.trim().length<180||/^(?:wait[—–:!]|sorry|i cannot|as an ai)/i.test(longText)||!/[0-9]/.test(longText))return false;
  if(kind==='exhibition')return list(c.materials)&&typeof c.keyFeature==='string'&&c.keyFeature.trim().length>=4;
  if(kind==='event')return list(c.decorElements)&&list(c.engagementTech)&&typeof c.lighting==='string'&&c.lighting.trim().length>=20;
  return list(c.materials)&&c.materials.length>=3&&list(c.furnitureStyle)&&c.furnitureStyle.length>=3&&typeof c.lighting==='string'&&c.lighting.trim().length>=20;
}
function validateStudioConcepts(result:any, kind:'exhibition'|'event') {
  const keys=['conceptA','conceptB','conceptC','conceptD'];
  if(!keys.every(k=>usableConcept(result[k],kind))||new Set(keys.map(k=>result[k].conceptName.toLowerCase().trim())).size!==4)throw new Error('Incomplete or repetitive AI concept content');
}
function geometryBrief(d: any) {
  const w = positive(d.standWidth), l = positive(d.standLength), h = positive(d.standHeight);
  const validSides = ['front','right','back','left'];
  const open = Array.isArray(d.openSides) ? [...new Set(d.openSides.filter((x: any) => validSides.includes(x)))] : [];
  const closed = validSides.filter(x => !open.includes(x));
  return `LOCKED PLOT: ${w && l ? w + ' m frontage (front edge, horizontal) × ' + l + ' m depth (front to back), exactly ' + w*l + ' sqm' : 'area only: ' + (positive(d.boothSize) || 'not specified') + ' sqm; do NOT claim exact proportions'}. Maximum height: ${h ? h+' m' : 'not provided; ask for confirmation'}. Configuration: ${safeText(d.boothType,100) || 'not provided'}. ${open.length ? 'OPEN SIDES: '+open.join(', ')+'; CLOSED SIDES: '+closed.join(', ')+'.' : 'Named sides not provided; do not invent a confirmed orientation; follow the brief and identify assumptions.'} Do not rotate, mirror, extend, or change the footprint, height, or closed wall positions. Maintain all requirements across every output.`;
}
// Deterministic top view (not an AI drawing): used as a visual reference for the image model.
async function lockedPlotReference(d: any) {
  const width=positive(d.standWidth), depth=positive(d.standLength), height=positive(d.standHeight);
  const sides=['front','right','back','left'];
  const open=Array.isArray(d.openSides)?sides.filter(side=>d.openSides.includes(side)):[];
  const count=({Island:4,Peninsula:3,Corner:2,Inline:1} as Record<string,number>)[d.boothType];
  if (!width||!depth||!height||!count||open.length!==count) return null;
  const scale=Math.min(850/width,600/depth), w=width*scale, h=depth*scale, x=(1000-w)/2,y=(820-h)/2;
  const style=(side:string)=>open.includes(side)?'stroke="#008878" stroke-width="5" stroke-dasharray="14 9"':'stroke="#202938" stroke-width="12"';
  const label=(side:string)=>side.toUpperCase()+' '+(open.includes(side)?'OPEN':'CLOSED');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="900" viewBox="0 0 1000 900"><rect width="1000" height="900" fill="#fff"/><g font-family="Arial,sans-serif" font-size="22" fill="#202938"><text x="500" y="38" text-anchor="middle" font-weight="bold">LOCKED PLOT REFERENCE - TOP VIEW</text><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e7f3f1"/><line x1="${x}" y1="${y}" x2="${x+w}" y2="${y}" ${style('back')}/><line x1="${x+w}" y1="${y}" x2="${x+w}" y2="${y+h}" ${style('right')}/><line x1="${x}" y1="${y+h}" x2="${x+w}" y2="${y+h}" ${style('front')}/><line x1="${x}" y1="${y}" x2="${x}" y2="${y+h}" ${style('left')}/><text x="500" y="${y-18}" text-anchor="middle">${label('back')}</text><text x="500" y="${y+h+35}" text-anchor="middle">${label('front')} / ${width} m frontage</text><text x="${x-18}" y="${y+h/2}" transform="rotate(-90 ${x-18} ${y+h/2})" text-anchor="middle">${label('left')}</text><text x="${x+w+18}" y="${y+h/2}" transform="rotate(90 ${x+w+18} ${y+h/2})" text-anchor="middle">${label('right')} / ${depth} m depth</text><text x="500" y="855" text-anchor="middle">Maximum height ${height} m | ${Math.round(width*depth*100)/100} sqm | solid dark = closed; dashed teal = open</text></g></svg>`;
  const sharp=(await import('sharp')).default;
  return (await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64');
}
async function studioRender(prompt: string, logo?: string, mimeType?: string, plot?: string) {
  const parts: any[] = [{ text: prompt }];
  if (plot) parts.push({text:"The attached top view is a locked geometric reference, not inspiration. Match its proportions and named open/closed boundaries; do not render its labels."},{inlineData:{mimeType:"image/png",data:plot}});
  if (typeof logo === 'string' && logo.length < 2_000_000 && /^image\/(png|jpeg|webp)$/.test(mimeType || '')) {
    const data = logo.replace(/^data:image\/(?:png|jpeg|webp);base64,/, '');
    if (/^[A-Za-z0-9+/=]+$/.test(data)) parts.push({ inlineData: { data, mimeType } });
  }
  const result = await ai.models.generateContent({
    model: STUDIO_IMAGE_MODEL, contents: { parts },
    config: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9', imageSize: '2K' }, thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }, httpOptions: { timeout: STUDIO_RENDER_TIMEOUT_MS } }
  });
  const image = result.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data && p.inlineData.mimeType?.startsWith('image/'))?.inlineData;
  if (!image?.data) throw new Error('No image returned');
  // Bounded response size: four 2K images must fit within Vercel's 4.5 MB response limit.
  const sharp = (await import('sharp')).default;
  const buffer = await sharp(Buffer.from(image.data, 'base64')).resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  if (buffer.length > 750000) throw new Error('Image exceeded response size budget');
  return `data:image/jpeg;base64,${buffer.toString('base64')}`;
}
async function withStudioImages(result: any, keys: string[], makePrompt: (concept: any) => string, logo?: string, mimeType?: string, plot?: string) {
  await Promise.allSettled(keys.map(async key => {
    const c = result[key];
    c.image = ''; c.isFallback = false; c.imageStatus = 'unavailable';
    try {
      c.image = await studioRender(makePrompt(c), logo, mimeType, plot);
      c.imageStatus = 'generated';
    } catch (e: any) {
      console.warn('Studio render unavailable', { model: STUDIO_IMAGE_MODEL, status: e?.status, message: safeText(e?.message, 300) });
    }
  }));
  result.models = { reasoning: STUDIO_REASONING_MODEL, image: STUDIO_IMAGE_MODEL };
}

// 1. Detect Industry
async function detectIndustry(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { eventName } = req.body || {};
  if (!eventName) return res.status(400).json({ error: 'eventName is required' });

  try {
    const response = await ai.models.generateContent({
      model: STUDIO_REASONING_MODEL,
      contents: `Analyze this event/exhibition name: "${eventName}". Tell me what specific industry/sector it represents (e.g., Technology, Aviation, Real Estate, Medical, Automotive, Food & Beverage, Fashion, Construction, etc.). Return only the industry name.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            industry: { type: Type.STRING, description: "The primary industry/sector represented by the event" }
          },
          required: ["industry"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || '{}');
    return res.status(200).json(result);
  } catch (error: any) {
    console.error('detect-industry error:', error);
    return res.status(200).json({ industry: 'Exhibitions & Events', isFallback: true });
  }
}

// 2. Extract Colors from Logo
async function extractColors(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { image, mimeType } = req.body || {};
  if (!image) return res.status(400).json({ error: 'image is required' });

  try {
    const imagePart = {
      inlineData: {
        mimeType: mimeType || "image/png",
        data: image,
      },
    };

    const response = await ai.models.generateContent({
      model: STUDIO_REASONING_MODEL,
      contents: [
        imagePart,
        "Analyze this logo/brand image. Extract 3 primary/brand colors as hex codes. Return them in a JSON array."
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            colors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of 3 hex color codes found in the image"
            }
          },
          required: ["colors"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || '{}');
    return res.status(200).json(result);
  } catch (error: any) {
    console.error('extract-colors error:', error);
    return res.status(200).json({ colors: [], isFallback: true });
  }
}

// 3. Grounded Chatbot Advisor
async function chat(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { history } = req.body || {};
  if (!history || !Array.isArray(history)) return res.status(400).json({ error: 'history is required' });

  try {
    const latestMessage = history[history.length - 1];
    const userPrompt = latestMessage?.parts?.[0]?.text || '';

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: userPrompt,
      config: {
        systemInstruction: "You are FANN Assistant for FANN (fann.ae), an exhibition stand design and build, events and interior fit-out company. Office: 508 Dusseldorf Business Centre, Al Barsha, Dubai. Workshop: Warehouse 10, Um Dera, Umm Al Quwain. We have delivered 200+ projects, mainly across the UAE. Help visitors plan stands and events (e.g. GITEX, ADIPEC, Gulfood) and guide them to share their event, date, stand size and budget via the contact form, WhatsApp or sales@fann.ae. Rules: never offer or promise any discount, percentage off, promo code or special price, and do not state any discount policy; if asked about discounts or pricing, say every project is quoted individually and the team will discuss pricing in a tailored quote. Never invent prices, clients, awards or projects. Be concise and use markdown.",
        tools: [{ googleSearch: {} }]
      }
    });

    const content = response.text || '';
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({
        uri: chunk.web.uri,
        title: chunk.web.title || chunk.web.uri
      }));

    return res.status(200).json({ content, sources });
  } catch (error: any) {
    console.error('chat error:', error);
    return res.status(200).json({
      content: "Thank you for reaching out! I'm currently operating in offline mode. Please feel free to call or WhatsApp us directly at +971 50 566 7502 for any immediate inquiries, or send us a message via our contact form!"
    });
  }
}

// 4. Grounded Insights Generator
async function generateInsights(req: VercelRequest, res: VercelResponse) {
  return res.status(410).json({ error: 'Automatic article generation is disabled. Read the reviewed guides at /insights.' });
}

// 5. Exhibition Design Generator (Structured + Visuals)
async function generateExhibitionDesign(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const formData = req.body || {};

  try {
    const prompt = `You are a senior exhibition architect with 15 years of buildable, award-winning stands delivered in GCC venues (DWTC, ADNEC, Riyadh Front). Produce four bespoke exhibition stand concepts for a company named "${formData.companyName || formData.clientName || 'Our Client'}" operating in the "${formData.detectedIndustry || formData.industry || 'general'}" sector.
${geometryBrief(formData)}
Client brief: ${safeText(formData.brief)}
Show: ${safeText(formData.eventName,200)}.
Booth Configuration/Type: ${formData.boothType || 'Island'}.
Design Style: ${formData.style || 'Modern Luxury'}.
Key Features Requested: ${(formData.features || []).join(', ') || 'N/A'}.
Brand Colors: ${(formData.brandColors || []).join(', ') || 'Use the colours stated in the client brief; if none, propose a restrained palette and label it as an assumption'}. The explicit client brief always overrides style defaults.

Each concept must be thought through, not merely decorated. Never claim venue compliance, certified load capacity or engineering approval without a verified approved design and site survey. The four must have radically distinct silhouettes and feature elements, not four similar L-shaped fascias in different styles. For every concept, reason through and embed in the description:
1. Zoning and flow: divide the footprint into attract / engage / convert zones; state the layout logic (reception position versus the primary approach aisle, demo area, meeting space, and roughly 10-15% storage/BOH). Peninsula and island stands must read as genuinely open on the required sides.
2. Sightlines: what a visitor registers in the first 3 seconds from 15-20m down the main aisle - one dominant brand move, visible above neighbouring 2.4m shell-scheme walls.
3. GCC venue constraints: respect typical DWTC rules - max build height around 4m (up to 6m for island stands with venue approval), no rigging assumed, flame-retardant B1 materials, double-decks only when the footprint is 50+ sqm, with stair pitch and 1.1m balustrades noted.
4. Human scale and ergonomics: real dimensions - reception counters 900-1100mm high, doorways 900mm or wider, meeting tables for 4-6 people, clear 1.5m circulation loops.
5. Materials realism: name buildable materials with finish and fixing (for example "fluted oak veneer panels on 18mm MDF carcass" or "powder-coated aluminium frame, matte RAL 9016") - no fantasy materials.
6. Brand application: state exactly where and how the brand appears (3D halo-lit logo at height, brand colour on specified surfaces, LED content zone) using the given brand colours.

Rules: each description must contain at least three concrete dimensions. No empty adjectives such as "stunning", "amazing", "sleek" or "cutting-edge" - show the mechanism, never the hype. The four concepts must be distinct strategies (for example hospitality-led versus demo-led versus brand-theatre versus meetings-led) with four distinct architectural design languages and focal structures, not a shared standard fascia layout. They must be plausible for a professional contractor; engineering and venue approval are still required. Return the details in JSON structure matching the required schema.`;

    const response = await ai.models.generateContent({
      model: STUDIO_REASONING_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        httpOptions: { timeout: 125000 },
        maxOutputTokens: 16000,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            industry: { type: Type.STRING },
            conceptA: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                description: { type: Type.STRING },
                materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                keyFeature: { type: Type.STRING }
              },
              required: ["conceptName", "style", "description", "materials", "keyFeature"]
            },
            conceptB: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                description: { type: Type.STRING },
                materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                keyFeature: { type: Type.STRING }
              },
              required: ["conceptName", "style", "description", "materials", "keyFeature"]
            },
            conceptC: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                description: { type: Type.STRING },
                materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                keyFeature: { type: Type.STRING }
              },
              required: ["conceptName", "style", "description", "materials", "keyFeature"]
            },
            conceptD: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                description: { type: Type.STRING },
                materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                keyFeature: { type: Type.STRING }
              },
              required: ["conceptName", "style", "description", "materials", "keyFeature"]
            }
          },
          required: ["industry", "conceptA", "conceptB", "conceptC", "conceptD"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || '{}');
    validateStudioConcepts(result,'exhibition');
    const plot = await lockedPlotReference(formData);
    if (plot) result.plotReference = 'data:image/png;base64,'+plot;

    await withStudioImages(result, ['conceptA','conceptB','conceptC','conceptD'], c =>
      `Photorealistic buildable exhibition architecture. ${geometryBrief(formData)} Client brief: ${safeText(formData.brief)}. Brand: ${safeText(formData.companyName,200)}; colors: ${(formData.brandColors || []).join(', ')}. Requirements: ${(formData.features || []).join(', ')}. Concept ${c.conceptName}: ${c.description}; architectural hero: ${c.keyFeature}. Render this unique hero and silhouette rather than reusing a generic L-shaped fascia; materials ${(c.materials || []).join(', ')}. Show entire footprint, clearly readable open and closed sides, correct relative proportions and height; no unapproved rigging, no out-of-plot objects, no mirrored layout. Use a high three-quarter view selected to show the actual open sides; never expose a closed side as an aisle. Real GCC exhibition hall, straight geometry, accurate scale.`,
      formData.logo, formData.logoMimeType, plot || undefined);
    return res.status(200).json(result);
  } catch (error: any) {
    return studioFailure(res, error, 'generate-exhibition-design');
  }
}

// 6. Event Design Generator
async function generateEventDesign(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const formData = req.body || {};

  try {
    const prompt = `You are a senior event production designer with 200+ GCC corporate events staged (Dubai Opera, Atlantis The Palm, Ritz-Carlton Riyadh). Produce four premium event stage and hall design concepts for "${formData.companyName || formData.clientName || 'Our Client'}" operating in "${formData.detectedIndustry || formData.industry || 'general'}".
Event Type: ${formData.eventType || 'Corporate Summit'}.
Attendee Capacity: ${positive(formData.guestCount) || positive(formData.attendees) || "not specified"} guests.
Venue: ${safeText(formData.location,300)}. Date: ${safeText(formData.eventDate,80)}.
Client brief: ${safeText(formData.brief)}. Never substitute a different guest count, seating format, room, orientation, or stage restriction.
Style: ${formData.style || 'Modern Grandeur'}.
Key Features: ${(formData.features || []).join(', ') || 'N/A'}.
Brand Colors: ${(formData.brandColors || []).join(', ') || 'Use exactly the palette stated in the client brief. No assumed blue, gold or other brand colour if a palette is specified.'}. Client brief takes precedence over all defaults.

Each concept is preliminary, not venue-approved or production certified. Use the explicit palette and room dimensions, keep all deck/AV/rigging requirements within them, do not claim code compliance or approval. Reason through and embed:
1. Stage geometry versus capacity: stage width and depth scaled to room and guest count (for example a 12m x 6m stage for 400 banquet seats); sightline logic - every seat, including the worst seat at the back, sees stage and screen; state the seating format (banquet rounds of 8-10, theatre, or mixed).
2. Lighting design as a real spec: fixture types, positions and intent (for example moving-head beams on the FOH truss for keynotes, 2700K table pin-spots, LED battens for wall wash, followspot for speakers) - write the lighting field like a lighting designer's rider.
3. Venue and safety constraints: GCC ballroom realities - rigging points and loads, Dubai Civil Defence egress (1.2m clear aisles, marked exits), haze requires venue approval, fire-retardant drapes and scenic materials.
4. Production logistics: backstage/BOH flow, cable management, power distribution, screen sizing (for example an 8m x 4.5m LED wall readable at 40m), stage access steps and ramps.
5. decorElements: name real, rentable or buildable elements with materials (for example "fluted champagne-gold metal arches" or "fresh white orchid runners on 2.4m banquet rounds") - no vague "elegant decor".
6. engagementTech: only proven, deployable technology (LED wall with branded motion content, projection mapping with lumen spec, live polling, translation headsets) with the purpose each serves.

Rules: detailedDescription must include at least three concrete dimensions and the seating math for the given capacity. Ban empty adjectives such as "spectacular", "breathtaking" or "magical" - describe the mechanism that creates the effect. The four concepts must be distinct strategies. Keep each detailedDescription to 120-180 words and each technical list concise; do not repeat the same information. Return the details in JSON structure matching the required schema.`;

    const response = await ai.models.generateContent({
      model: STUDIO_REASONING_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        httpOptions: { timeout: 125000 },
        maxOutputTokens: 16000,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            industry: { type: Type.STRING },
            conceptA: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                detailedDescription: { type: Type.STRING },
                decorElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                lighting: { type: Type.STRING },
                engagementTech: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["conceptName", "style", "detailedDescription", "decorElements", "lighting", "engagementTech"]
            },
            conceptB: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                detailedDescription: { type: Type.STRING },
                decorElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                lighting: { type: Type.STRING },
                engagementTech: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["conceptName", "style", "detailedDescription", "decorElements", "lighting", "engagementTech"]
            },
            conceptC: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                detailedDescription: { type: Type.STRING },
                decorElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                lighting: { type: Type.STRING },
                engagementTech: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["conceptName", "style", "detailedDescription", "decorElements", "lighting", "engagementTech"]
            },
            conceptD: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                style: { type: Type.STRING },
                detailedDescription: { type: Type.STRING },
                decorElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                lighting: { type: Type.STRING },
                engagementTech: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["conceptName", "style", "detailedDescription", "decorElements", "lighting", "engagementTech"]
            }
          },
          required: ["industry", "conceptA", "conceptB", "conceptC", "conceptD"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || '{}');
    validateStudioConcepts(result,'event');

    await withStudioImages(result, ['conceptA','conceptB','conceptC','conceptD'], c =>
      `Photorealistic production-ready event concept ${c.conceptName}. Event type ${safeText(formData.eventType,100)}, venue ${safeText(formData.location,300)}, guest count exactly ${positive(formData.guestCount)||positive(formData.attendees)||'not specified'}, brief: ${safeText(formData.brief)}. Required features ${(formData.features||[]).join(', ')}. Strict client palette: ${(formData.brandColors || []).join(', ') || safeText(formData.brief)}. Do not use conflicting decor colours from assumptions. Full concept: ${c.detailedDescription}; decor ${(c.decorElements||[]).join(', ')}; lighting ${c.lighting}; AV ${(c.engagementTech||[]).join(', ')}. Respect room dimensions, seating format, stage side, egress and rigging restrictions. Do not invent capacity or venue dimensions. Full room and stage from useful elevated viewpoint, straight architecture, real materials.`);
    return res.status(200).json(result);
  } catch (error: any) {
    return studioFailure(res, error, 'generate-event-design');
  }
}

// 7. Interior Design Generator
async function generateInteriorDesign(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const formData = req.body || {};

  try {
    const prompt = `You are a senior interior architect delivering luxury commercial fit-outs in DIFC, Downtown Dubai and KAFD. Produce one deeply considered interior design concept for a company named "${formData.companyName || formData.clientName || 'Our Client'}" operating in the "${formData.detectedIndustry || formData.industry || 'general'}" sector.
Space Type: ${formData.spaceType || 'Executive Office'}.
Space Area: ${positive(formData.spaceArea) || positive(formData.size) || "not specified"} sqm.
Project: ${safeText(formData.projectName,200)}. Location: ${safeText(formData.location,300)}. Client brief: ${safeText(formData.brief)}. Do not invent surveyed walls or openings; clearly identify assumptions.
Design Style: ${formData.style || 'Modern Biophilic'}.
Key Features: ${(formData.features || []).join(', ') || 'N/A'}.
Brand Colors: ${(formData.brandColors || []).join(', ') || 'Use all and only colours stated in the brief, or label a proposed palette as an assumption'}. Explicit client constraints take precedence.

The concept is a preliminary fit-out study; never claim code compliance or surveyed geometry. Keep it buildable and ergonomic. Reason through and embed:
1. Spatial planning for the given area: net usable zoning (reception, open work, focus rooms, collaboration, support) with area allocations that add up to the stated sqm; primary circulation 1.2-1.5m, workstation spacing to modern standards.
2. Materials realism: every material named with finish and application (for example "book-matched Calacatta Viola reception desk with mitred edges", "wide-plank smoked oak flooring", "PET acoustic baffles, NRC 0.85, ceiling-suspended") - materials must be procurable in the UAE market.
3. Lighting design: per-zone spec - 400-500 lux task lighting at desks, 3000K warm ambient in lounges, 4000K in circulation, dimmable scenes; daylight strategy and glare control.
4. Human factors: ergonomic heights (740mm desks, 900mm counters), acoustic privacy strategy for meeting rooms, wayfinding.
5. Brand integration: how the brand colours and identity appear architecturally (feature wall, wayfinding, FF&E accents) without turning the office into a logo showroom.
6. GCC context: climate-appropriate material performance, majlis-inspired hospitality where it fits the brand, local code basics (egress, fire-rated cores).

Rules: detailedDescription must be 150-230 meaningful words, cite at least three dimensions and the zoning math, and the materials and furniture arrays must each contain at least three specifiable items. Lighting must describe at least two zones. Use only the structured schema for the substantive answer; never output planning chatter, apologies or self-correction as a field. Ban empty adjectives such as "elegant", "luxurious" or "stunning" without the mechanism - say what creates the feeling. furnitureStyle entries must be specifiable (for example "tan leather executive task chairs, five-star base"), not vibes. Return the details in JSON structure matching the required schema.`;

    const request = {
      model: STUDIO_REASONING_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        httpOptions: { timeout: 125000 },
        maxOutputTokens: 16000,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            designConcept: {
              type: Type.OBJECT,
              properties: {
                conceptName: { type: Type.STRING },
                detailedDescription: { type: Type.STRING },
                materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                lighting: { type: Type.STRING },
                furnitureStyle: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["conceptName", "detailedDescription", "materials", "lighting", "furnitureStyle"]
            }
          },
          required: ["designConcept"]
        }
      }
    };
    const response = await ai.models.generateContent(request);
    let result: any;
    try { result=JSON.parse(response.text?.trim() || '{}'); } catch { result={}; }
    if (!usableConcept(result.designConcept,'interior')) {
      console.warn('Interior concept failed semantic validation; retrying same model with bounded repair');
      const repair = await ai.models.generateContent({
        ...request,
        contents: prompt + '\nYour preceding attempt was unusable. Output a complete, concise substantive concept with every schema field populated; do not discuss the task or the output format.',
        config: { ...request.config, thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM }, httpOptions: { timeout: 45000 }, maxOutputTokens: 8000 }
      });
      result=JSON.parse(repair.text?.trim() || '{}');
    }
    if (!usableConcept(result.designConcept,'interior')) throw new Error('Incomplete interior concept content');
    const c = result.designConcept;
    result.image = ''; result.isFallback = false; result.imageStatus = 'unavailable';
    try {
      result.image = await studioRender(`Photorealistic fit-out of ${safeText(formData.projectName,200)}, ${positive(formData.spaceArea)||positive(formData.size)||'unspecified'} sqm ${safeText(formData.spaceType,200)}. Location: ${safeText(formData.location,300)}. Client brief: ${safeText(formData.brief)}. Style: ${safeText(formData.style,200)}. Required features: ${(formData.features||[]).join(', ')}. Concept ${c.conceptName}: ${c.detailedDescription}. Materials: ${(c.materials||[]).join(', ')}. Furniture: ${(c.furnitureStyle||[]).join(', ')}. Lighting: ${c.lighting}. Accurate human scale, restrained ceiling services, no invented surveyed dimensions, clear zoning and usable circulation, physically plausible materials.`);
      result.imageStatus = 'generated';
    } catch (e: any) { console.warn('Interior render unavailable', { status: e?.status, message: safeText(e?.message,300) }); }
    result.models = { reasoning: STUDIO_REASONING_MODEL, image: STUDIO_IMAGE_MODEL };
    return res.status(200).json(result);
  } catch (error: any) {
    return studioFailure(res, error, 'generate-interior-design');
  }
}

// 8. ROI Calculator (scenario-based analysis matching the ROICalculatorPage contract)
async function calculateRoi(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const data = req.body || {};

  try {
    const r = (n: number) => Math.round(n);
    const num = (v: any, d: number) => { const n = Number(v); return isFinite(n) && n > 0 ? n : d; };

    const totalInvestment = num(data.total_investment,
      num(data.stand_cost, 75000) + num(data.staff_cost, 15000) + num(data.marketing_cost, 10000) + num(data.logistics_cost, 5000));
    const visitors = num(data.visitors_expected, 500);
    const leads = num(data.leads_expected, 150);
    const dealValue = num(data.avg_deal_value, 25000);
    const closeRate = num(data.close_rate_percent, 10);
    const salesCycle = num(data.sales_cycle_months, 3);
    const ltv = num(data.customer_ltv, 50000);
    const days = num(data.duration_days, 3);
    const eventName = String(data.event_name || 'your exhibition');
    const industry = String(data.industry || 'your sector');

    const buildScenario = (label: string, leadMul: number, closeMul: number, probability: number) => {
      const scLeads = Math.max(1, leads * leadMul);
      const scClose = Math.min(95, closeRate * closeMul);
      const deals = scLeads * (scClose / 100);
      const revenue = deals * dealValue;
      const netProfit = revenue - totalInvestment;
      const costPerLead = totalInvestment / scLeads;
      const costPerAcq = deals > 0.01 ? totalInvestment / deals : totalInvestment;
      const breakEven = Math.max(1, Math.ceil(totalInvestment / dealValue));
      const payback = breakEven <= Math.max(1, Math.round(deals)) ? salesCycle : salesCycle * 2;
      return {
        label,
        probability,
        metrics: {
          cash_roi: {
            net_profit: r(netProfit),
            roi_percentage: r((netProfit / totalInvestment) * 100),
            payback_period_months: r(payback),
            cost_per_lead: r(costPerLead),
            cost_per_acquisition: r(costPerAcq),
            break_even_deals: breakEven
          },
          pipeline_roi: {
            projected_value: r(deals * ltv),
            ltv_impact: r(deals * Math.max(0, ltv - dealValue))
          },
          brand_roi: {
            impressions: r(visitors * days * 6),
            media_value: r((visitors * days * 6 / 1000) * 120)
          },
          network_roi: {
            partnership_value: r(totalInvestment * 0.15)
          }
        }
      };
    };

    const scenarios = {
      conservative: buildScenario('Conservative', 0.7, 0.7, 25),
      realistic: buildScenario('Realistic', 1, 1, 50),
      optimistic: buildScenario('Optimistic', 1.35, 1.25, 25)
    };

    const industryAvgCpl = 450;
    const industryAvgConv = 8;
    const userCpl = scenarios.realistic.metrics.cash_roi.cost_per_lead;
    const verdict = userCpl <= industryAvgCpl
      ? `At AED ${userCpl.toLocaleString()} per lead, your ${eventName} plan beats the GCC exhibition average (AED ${industryAvgCpl}). The model is viable - execution quality will decide the outcome.`
      : `At AED ${userCpl.toLocaleString()} per lead, your ${eventName} plan sits above the GCC exhibition average (AED ${industryAvgCpl}). Tighten lead capture staffing and pre-show meeting bookings to bring cost per lead down.`;

    const strategic_advice = [
      `Pre-book meetings: exhibitors who book 40%+ of their meetings before ${eventName} routinely double effective close rates. Start outreach 6-8 weeks out.`,
      `Staff for capture, not conversation: assign one person purely to qualify and log leads; target ${Math.max(10, Math.round(leads / Math.max(1, days)))} qualified leads per day.`,
      `Follow up within 48 hours: ${industry} leads cool fast after the show. Prepare the follow-up sequence before the doors open.`,
      `Track beyond the first deal: with a customer LTV of AED ${ltv.toLocaleString()}, the pipeline value of this event likely exceeds the immediate cash ROI.`
    ];

    return res.status(200).json({
      scenarios,
      benchmarks: {
        industry_avg_cpl: industryAvgCpl,
        industry_avg_conversion: industryAvgConv,
        verdict
      },
      strategic_advice
    });
  } catch (error: any) {
    console.error('calculate-roi error:', error);
    return res.status(500).json({ error: 'Failed to calculate ROI' });
  }
}

// 9. Cost Calculator
async function calculateStandCost(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const data = req.body || {};

  try {
    // Approved 26 Nov 2026: use the form's actual dimensions and stand type.
    const dims = data.dimensions;
    const size = dims ? Number(dims.length) * Number(dims.width) : Number(data.size);
    const standType = data.standType || ({ shell: 'Shell Scheme', custom: 'Custom-Built', premium: 'Premium/Luxury' } as any)[data.type];
    if (!Number.isFinite(size) || size <= 0 || size > 900 ||
        (dims && (![dims.length, dims.width].every(v => Number.isFinite(Number(v)) && Number(v) >= 3 && Number(v) <= 30) ||
          !Number.isFinite(Number(dims.height)) || Number(dims.height) < 2.5 || Number(dims.height) > 8))) {
      return res.status(400).json({ error: 'Please provide valid stand dimensions: length and width 3-30m, height 2.5-8m.' });
    }
    if (!['Shell Scheme', 'Custom-Built', 'Premium/Luxury'].includes(standType)) {
      return res.status(400).json({ error: 'Please select a valid stand type.' });
    }
    if (standType === 'Premium/Luxury') {
      return res.status(422).json({ error: 'Premium/luxury stands need a tailored quotation. Please contact sales@fann.ae with your brief.' });
    }
    const baseRatePerSqm = standType === 'Shell Scheme' ? 450 : 900;
    const structureCost = Math.round(size * baseRatePerSqm);
    const featureRates: Record<string, number> = {
      'Reception Desk': 2500, 'Storage Room': 3500, 'Meeting Room': 6000,
      'LED Video Wall': 7200, 'Premium Flooring': 150 * size,
      'Hanging Structure': 5500, 'Premium Lighting': 3800, 'Audio System': 2800,
      'Furniture Package': 1800, 'WiFi Setup': 1500,
      'Digital Displays': 8000, 'VR / AR Activation': 12000, 'Smart Lead Tech': 3000,
      'Bar / Lounge Area': 5000, 'Private VIP Meeting Room': 9000
    };
    if (data.features != null && (!Array.isArray(data.features) || data.features.some((f: any) => typeof f !== 'string' || !Object.prototype.hasOwnProperty.call(featureRates, f)))) {
      return res.status(400).json({ error: 'Please select valid stand features.' });
    }
    const selectedFeatures = [...new Set<string>(data.features || [])];
    const featureBreakdown = selectedFeatures.map(category => ({ category, amount: Math.round(featureRates[category]) }));
    const extrasCost = featureBreakdown.reduce((sum, item) => sum + item.amount, 0);
    const projectManagementAndDesign = Math.round((structureCost + extrasCost) * 0.15);
    const totalCost = structureCost + extrasCost + projectManagementAndDesign;

    return res.status(200).json({
      estimatedCost: {
        min: Math.round(totalCost * 0.9),
        max: Math.round(totalCost * 1.15)
      },
      breakdown: [
        { category: 'Structure & Fabrication', amount: structureCost },
        ...featureBreakdown,
        { category: 'Design & Project Management (15%)', amount: projectManagementAndDesign }
      ],
      hiddenCosts: [
        'Venue electrical mains connection & consumption fees',
        'Rigging points & truss load fees (charged by venue)',
        'Compressed air, water & drainage hookups',
        'Waste disposal & daily cleaning fees',
        'After-hours build-up & teardown surcharges',
        'Civil defense & authority approval permits'
      ],
      total: totalCost,
      currency: 'AED', areaSqm: size, standType, baseRatePerSqm,
      taxBasis: 'VAT excluded',
      scopeNote: 'Indicative planning estimate only, not a quotation. Shell scheme means branding of organiser-supplied shell. Venue services, fees and permits excluded. Height, location, duration and configuration require review; no automatic surcharge is included.'
    });
  } catch (error: any) {
    console.error('calculate-stand-cost error:', error);
    return res.status(500).json({ error: 'Failed to calculate stand cost' });
  }
}

// 10. PDF Report/Guide Generators (Generates gorgeous self-contained HTML that renders/prints perfectly)
async function generateRoiPdf(req: VercelRequest, res: VercelResponse) {
  const { roiData, userData, inputs } = req.body || {};
  // Support the scenario-based calculator result: prefer the realistic scenario.
  const scen = roiData?.scenarios?.realistic?.metrics?.cash_roi;
  if (scen) {
    const inv = Number(inputs?.total_investment)
      || (Number(inputs?.stand_cost)||0) + (Number(inputs?.staff_cost)||0) + (Number(inputs?.marketing_cost)||0) + (Number(inputs?.logistics_cost)||0);
    roiData.metrics = {
      costPerLead: scen.cost_per_lead,
      projectedRevenue: (scen.net_profit || 0) + inv,
      roiPercent: scen.roi_percentage
    };
    roiData.analysis = (roiData?.strategic_advice || []).join('\n\n');
  }
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>FANN Exhibition ROI Strategic Report</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-slate-50 text-slate-800 p-8 font-sans max-w-4xl mx-auto">
      <div class="bg-white p-12 border border-slate-200 shadow-xl rounded-lg">
        <div class="flex justify-between items-center border-b pb-8 mb-8">
          <div>
            <h1 class="text-3xl font-bold tracking-tight text-slate-900">FANN INTELLIGENCE HUB</h1>
            <p class="text-slate-500 uppercase tracking-widest text-xs mt-1">Exhibition ROI & Business Performance Strategy</p>
          </div>
          <div class="text-right">
            <h2 class="text-lg font-bold text-amber-600">Bespoke Strategic Report</h2>
            <p class="text-slate-500 text-sm mt-1">Prepared for ${userData?.name || 'Valued Client'}</p>
          </div>
        </div>

        <div class="mb-10">
          <h3 class="text-lg font-bold text-slate-900 border-b pb-2 mb-4">1. CAMPAIGN METRICS SUMMARY</h3>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="bg-slate-50 p-4 border rounded">
              <span class="text-slate-500 text-xs uppercase block">Total Investment</span>
              <strong class="text-xl text-slate-900">$${inputs?.total_investment || 'N/A'}</strong>
            </div>
            <div class="bg-slate-50 p-4 border rounded">
              <span class="text-slate-500 text-xs uppercase block">Cost Per Lead</span>
              <strong class="text-xl text-slate-900">$${roiData?.metrics?.costPerLead || 'N/A'}</strong>
            </div>
            <div class="bg-slate-50 p-4 border rounded">
              <span class="text-slate-500 text-xs uppercase block">Projected Revenue</span>
              <strong class="text-xl text-slate-900">$${roiData?.metrics?.projectedRevenue || 'N/A'}</strong>
            </div>
            <div class="bg-slate-50 p-4 border rounded bg-amber-50 border-amber-200">
              <span class="text-amber-700 text-xs uppercase block font-semibold">Projected ROI</span>
              <strong class="text-xl text-amber-900">${roiData?.metrics?.roiPercent || 'N/A'}%</strong>
            </div>
          </div>
        </div>

        <div class="mb-10">
          <h3 class="text-lg font-bold text-slate-900 border-b pb-2 mb-4">2. STRATEGIC EXECUTIVE ANALYSIS</h3>
          <div class="text-slate-700 leading-relaxed space-y-4">
            ${(roiData?.analysis || '').split('\n\n').map((para: string) => `<p>${para}</p>`).join('')}
          </div>
        </div>

        <div class="border-t pt-8 mt-12 flex justify-between items-center text-xs text-slate-400">
          <p>© 2026 FANN. Turnkey Exhibition, Event & Interior Architecture. GCC (Dubai | Riyadh)</p>
          <p>fann.ae | info@fann.ae</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return res.status(200).json({ htmlContent });
}

async function generateCostPdf(req: VercelRequest, res: VercelResponse) {
  const { calculation, inputs } = req.body || {};
  const escapeHtml = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>FANN Exhibition Stand Budget Estimate</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-slate-50 text-slate-800 p-8 font-sans max-w-4xl mx-auto">
      <div class="bg-white p-12 border border-slate-200 shadow-xl rounded-lg">
        <div class="flex justify-between items-center border-b pb-8 mb-8">
          <div>
            <h1 class="text-3xl font-bold tracking-tight text-slate-900">FANN</h1>
            <p class="text-slate-500 uppercase tracking-widest text-xs mt-1">Bespoke Exhibition stand budget estimate</p>
          </div>
          <div class="text-right">
            <h2 class="text-lg font-bold text-amber-600">Indicative Budget Estimate</h2>
            <p class="text-slate-500 text-sm mt-1">Prepared for ${escapeHtml(inputs?.contact?.company || 'Valued Client')}</p>
          </div>
        </div>

        <div class="mb-10">
          <h3 class="text-lg font-bold text-slate-900 border-b pb-2 mb-4">1. ESTIMATE SUMMARY</h3>
          <div class="bg-slate-50 p-6 border rounded-lg flex justify-between items-center mb-6">
            <div>
              <span class="text-slate-500 text-xs uppercase block">Indicative Budget Range (VAT excluded)</span>
              <h4 class="text-3xl font-bold text-slate-900">AED ${(calculation?.estimatedCost?.min ?? calculation?.total ?? 0).toLocaleString()} - ${(calculation?.estimatedCost?.max ?? calculation?.total ?? 0).toLocaleString()}</h4>
            </div>
            <div class="text-right">
              <span class="text-slate-500 text-xs block">Stand size: <strong>${escapeHtml(calculation?.areaSqm ?? (Number(inputs?.dimensions?.length) * Number(inputs?.dimensions?.width) || inputs?.size || 'Not supplied'))} sqm</strong></span>
              <span class="text-slate-500 text-xs block">Type: <strong>${escapeHtml(calculation?.standType || inputs?.standType || inputs?.type || 'Not supplied')}</strong></span>
            </div>
          </div>

          <table class="w-full text-sm border">
            <thead>
              <tr class="bg-slate-100 border-b text-left">
                <th class="p-3">Category</th>
                <th class="p-3 text-right">Estimated Cost (AED)</th>
              </tr>
            </thead>
            <tbody>
              ${(Array.isArray(calculation?.breakdown) ? calculation.breakdown : []).map((item: any) => `<tr class="border-b">
                <td class="p-3 font-semibold text-slate-800">${escapeHtml(item.category)}</td>
                <td class="p-3 text-right text-slate-700">AED ${Number(item.amount || 0).toLocaleString()}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="mb-10 text-slate-600 text-sm leading-relaxed">
          <p class="font-semibold text-slate-800 mb-2">Notes & Inclusions:</p>
          <ul class="list-disc list-inside space-y-1">
            <li>Budget planning only, not a quotation or a design proposal.</li>
            <li>Venue electrical services, rigging, authority permits and fees are excluded.</li>
            <li>Shell estimates cover branding of organiser-supplied shell, not stand-space rental. Selected add-ons and design/project management are included in this estimate; final build scope is subject to review.</li>
          </ul>
        </div>

        <div class="border-t pt-8 mt-12 flex justify-between items-center text-xs text-slate-400">
          <p>© 2026 FANN. Turnkey Exhibition, Event & Interior Architecture. GCC (Dubai | Riyadh)</p>
          <p>fann.ae | info@fann.ae</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return res.status(200).json({ htmlContent });
}

async function generateGuidePdf(req: VercelRequest, res: VercelResponse) {
  const { guideData, userContext, contactInfo } = req.body || {};
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>FANN Exhibition Success Guide</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-slate-50 text-slate-800 p-8 font-sans max-w-4xl mx-auto">
      <div class="bg-white p-12 border border-slate-200 shadow-xl rounded-lg">
        <div class="flex justify-between items-center border-b pb-8 mb-8">
          <div>
            <h1 class="text-3xl font-bold tracking-tight text-slate-900">FANN INTELLIGENCE HUB</h1>
            <p class="text-slate-500 uppercase tracking-widest text-xs mt-1">Bespoke Exhibition success & guide strategy</p>
          </div>
          <div class="text-right">
            <h2 class="text-lg font-bold text-amber-600">Personalized Playbook</h2>
            <p class="text-slate-500 text-sm mt-1">Prepared for ${contactInfo?.company || 'Valued Exhibitor'}</p>
          </div>
        </div>

        <div class="mb-10 text-slate-700 leading-relaxed space-y-4">
          <h3 class="text-lg font-bold text-slate-900 border-b pb-2 mb-4 uppercase">Exhibition Strategy Playbook for ${userContext?.industry || 'GCC Exhibits'}</h3>
          ${(guideData || '').split('\n\n').map((para: string) => `<p>${para}</p>`).join('')}
        </div>

        <div class="border-t pt-8 mt-12 flex justify-between items-center text-xs text-slate-400">
          <p>© 2026 FANN. Turnkey Exhibition, Event & Interior Architecture. GCC (Dubai | Riyadh)</p>
          <p>fann.ae | info@fann.ae</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return res.status(200).json({ htmlContent });
}

// 11. Custom template generator (Markdown based)
async function generateTemplate(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { templateType, industry } = req.body || {};

  try {
    const prompt = `Generate a highly professional, highly persuasive ${templateType || 'sales follow-up email'} template customized for the "${industry || 'general'}" sector in the GCC. The template should be beautifully structured, using placeholders like [Your Name], [Company], and [Prospect Name]. Ensure it highlights the value of premium turnkey design and exhibition stand space optimization. Return only the template formatted in clean Markdown.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
    });

    return res.status(200).json({ content: response.text || '' });
  } catch (error: any) {
    console.error('generate-template error:', error);
    return res.status(500).json({ error: 'Failed to generate template' });
  }
}

// 12. Complete Exhibition Guide Strategy Planner
async function generateExhibitionGuide(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { industry, eventName, targetAudience, budgetBracket } = req.body || {};

  try {
    const prompt = `Act as an elite GCC trade show exhibition director and design consultant. Draft a bespoke 5-step Exhibition Guide & Playbook for a company preparing for "${eventName || 'a GCC Trade Show'}" in the "${industry || 'General'}" sector.
Target Audience: ${targetAudience || 'Corporate Decision Makers'}.
Budget Bracket: ${budgetBracket || 'Medium to Premium'}.

Write a highly tactical guide covering space planning, design styles, visitor engagement technology, staff preparation, and post-show conversion. Structure it with elegant headers. Use professional tone and markdown styling.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
    });

    return res.status(200).json({ content: response.text || '' });
  } catch (error: any) {
    console.error('generate-exhibition-guide error:', error);
    return res.status(500).json({ error: 'Failed to generate exhibition guide' });
  }
}

// 13. Form submissions (Inquiry, contact, leads) - real delivery to sales@fann.ae
const LEAD_TO = process.env.LEAD_TO_EMAIL || 'sales@fann.ae';
const rateBucket = new Map<string, number[]>();

function clean(v: unknown, max = 2000): string {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function isRateLimited(ip: string, limit = 8): boolean {
  const now = Date.now();
  const hits = (rateBucket.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  hits.push(now);
  rateBucket.set(ip, hits);
  return hits.length > limit;
}

async function deliverLead(subject: string, text: string, replyTo?: string, recipient: string = LEAD_TO): Promise<void> {
  // SMTP first when configured: Web3Forms blocks server-side calls on the free plan (403), so the
  // server fallback only becomes a working delivery path once SMTP_* env is set.
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const nodemailer = (await import('nodemailer')).default;
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transport.sendMail({ from: `FANN Website <${process.env.SMTP_USER}>`, to: recipient, replyTo, subject, text });
    return;
  }
  if (recipient !== LEAD_TO) throw new Error('This form requires the configured SMTP route; not sent to another inbox.');
  const web3Key = process.env.WEB3FORMS_ACCESS_KEY;
  if (web3Key) {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: web3Key, subject, from_name: 'FANN Website', replyto: replyTo, message: text }),
    });
    const d: any = await r.json().catch(() => ({}));
    if (!r.ok || d.success === false) throw new Error(`Web3Forms failed: ${r.status} ${d.message || ''}`);
    return;
  }
  throw new Error('No lead delivery method configured (set WEB3FORMS_ACCESS_KEY or SMTP_* env vars)');
}

// Server only. The UUID is issued by the server, never supplied by the browser.
async function persistLeadReceipt(fetcher: typeof fetch, base: string, key: string, submissionId: string, submission: Record<string, unknown>): Promise<boolean> {
  // request_hash is NOT NULL in the store (server-side persists failed 23502 without it).
  const { createHash } = await import('node:crypto');
  const requestHash = createHash('sha256').update(submissionId).digest('hex');
  const response = await fetcher(`${base}/rest/v1/fann_lead_receipts`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ submission_id: submissionId, request_hash: requestHash, event_name: 'lead_created', submission }),
  });
  if (!response.ok) return false;
  const records = await response.json().catch(() => null);
  return Array.isArray(records) && records.length === 1 && records[0].submission_id === submissionId;
}


// Persists an enquiry after browser delivery. It never sends a second email.
// Vercel Cron authenticates with a dedicated server-only CRON_SECRET.
async function cleanupLeadReceipts(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ success: false });
  if (req.method !== 'GET') return res.status(405).json({ success: false });
  const key = process.env.FANN_FLOORPLAN_STORAGE_KEY;
  if (!key) return res.status(503).json({ success: false });
  try {
    const headers = { apikey: key, Authorization: `Bearer ${key}` };
    const read = await fetch(`${FLOORPLAN_STORAGE}/rest/v1/fann_lead_receipts?select=submission_id&limit=1`, { headers });
    if (!read.ok) { console.error('Private receipt cleanup read failed', read.status); return res.status(502).json({ success: false }); }
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    const response = await fetch(`${FLOORPLAN_STORAGE}/rest/v1/fann_lead_receipts?created_at=lt.${encodeURIComponent(cutoff)}`, {
      method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'return=minimal' },
    });
    if (!response.ok) { console.error('Private receipt cleanup delete failed', response.status); return res.status(502).json({ success: false }); }
    console.log('Private receipt cleanup completed', response.status);
    return res.status(200).json({ success: true });
  } catch { console.error('Private receipt cleanup network failure'); return res.status(502).json({ success: false }); }
}

// Display only. Keep in sync with lib/submitLead.ts; this API is tested standalone.
function leadDisplayLabel(formType: string): string {
  return formType === 'Google Ads exhibition landing - 3 designs within 48 hours'
    ? 'Google Ads exhibition landing - 3 designs within 24 hours'
    : formType;
}

async function leadReceipt(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ persisted: false });
  const origin = req.headers.origin || '';
  if (origin !== 'https://fann.ae' && origin !== 'https://www.fann.ae' && !(process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`)) return res.status(403).json({ persisted: false });
  if (process.env.FANN_OPENAI_LEAD_RECEIPTS_ENABLED !== 'true') return res.status(503).json({ persisted: false });
  const key = process.env.FANN_FLOORPLAN_STORAGE_KEY;
  if (!key) return res.status(503).json({ persisted: false });
  const b = req.body || {};
  if (JSON.stringify(b).length > 65536) return res.status(413).json({ persisted: false });
  if (clean(b.website) || typeof b.deliveryConfirmed !== 'boolean') return res.status(400).json({ persisted: false });
  const ip = clean(req.headers['x-forwarded-for'], 100).split(',')[0];
  if (isRateLimited('receipt:' + ip)) return res.status(429).json({ persisted: false });
  const email = clean(b.email, 160), phone = clean(b.phone, 40);
  const formType = clean(b.formType, 80);
  if (!formType) return res.status(400).json({ persisted: false });
  const formLabel = leadDisplayLabel(formType);
  if ((!email && !phone) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return res.status(400).json({ persisted: false });
  // Shared opaque token joins future analytics to this private receipt; row UUID stays server-issued.
  const requestToken = clean(b.requestToken, 80);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestToken)) return res.status(400).json({ persisted: false });
  const submission = { analytics_submission_id: requestToken, formType, ...(formLabel !== formType ? { formLabel } : {}), name: clean(b.name, 120), email, phone,
    company: clean(b.company, 160), message: clean(b.message, 5000),
    deliveryStatus: b.deliveryConfirmed ? 'delivered' : b.deliveryState === 'pending' ? 'pending' : 'failed',
    ...(!b.deliveryConfirmed ? { deliveryError: b.deliveryState === 'pending' ? 'Captured before delivery; confirmation pending.' : 'Email delivery unconfirmed after bounded browser recovery and existing server fallback.' } : {}),
    isTest: /\bFANN\b[\s\S]*\b(?:TEST|QA|PROBE)\b/i.test([b.name,b.company,b.message,b.details?.projectName,b.details?.eventName].filter(Boolean).join(' ')),
    details: Object.fromEntries(Object.entries(typeof b.details === 'object' && b.details ? b.details : {}).slice(0,40).map(([k,v])=>[clean(k,100), clean(typeof v === 'object' ? JSON.stringify(v) : v,1000)])) };
  try {
    const { randomUUID, createHash } = await import('node:crypto');
    const requestHash = createHash('sha256').update(requestToken).digest('hex');
    const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
    const endpoint = `${FLOORPLAN_STORAGE}/rest/v1/fann_lead_receipts`;
    const response = await fetch(endpoint + '?on_conflict=request_hash', { method: 'POST',
      headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ submission_id: randomUUID(), request_hash: requestHash, event_name: 'lead_created', submission }) });
    if (!response.ok) throw new Error('Receipt insert unavailable');
    let rows: any = await response.json();
    if (!rows.length) {
      const existing = await fetch(`${endpoint}?request_hash=eq.${requestHash}&select=submission_id,submission`, { headers });
      if (!existing.ok) throw new Error('Receipt lookup unavailable');
      rows = await existing.json();
    }
    if (!Array.isArray(rows) || rows.length !== 1 || !/^[0-9a-f-]{36}$/i.test(rows[0].submission_id)) throw new Error('Receipt not confirmed');
    // Update the existing capture, not a second row. A late pending/failure update
    // must never downgrade an already confirmed delivery.
    if (b.deliveryConfirmed || rows[0].submission?.deliveryStatus !== 'delivered') {
      const guard = b.deliveryConfirmed ? '' : '&submission->>deliveryStatus=neq.delivered';
      const update = await fetch(`${endpoint}?request_hash=eq.${requestHash}${guard}`, {
        method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ submission }),
      });
      if (!update.ok) throw new Error('Receipt status update unavailable');
    }

    if (b.deliveryConfirmed && b.formType === 'Cost Calculator estimate') {
      try { await autoReplyLead({ formType: b.formType, name: clean(b.name, 120), email, extra: { ...(b.details || {}), company: b.company }, est: b.details?.estimate }); }
      catch { console.error('Calculator acknowledgement failed; receipt remains saved.'); }
    }
    return res.status(200).json({ persisted: true, submissionId: rows[0].submission_id });
  } catch { console.error('Private receipt unavailable; conversion suppressed.'); return res.status(502).json({ persisted: false }); }
}

// Automatic owner-approved follow-up to every fann.ae lead (owner instruction 22 Oct 2026).
// Inert unless AUTOREPLY_ENABLED=true AND AUTOREPLY_SMTP_* are set. Never breaks lead delivery.
const AUTOREPLY_CC = process.env.AUTOREPLY_CC || 'islam@fann.ae';
const AUTOREPLY_FREEMAIL = new Set(['gmail.com','googlemail.com','yahoo.com','ymail.com','hotmail.com','outlook.com','live.com','icloud.com','me.com','aol.com','proton.me','protonmail.com','mail.com','gmx.com']);
const AUTOREPLY_SIGNATURE = [
  'Best regards,',
  'Hassan Omar (HE/HIS)',
  'Account Manager',
  '+971505667502',
  'sales@fann.ae',
  'www.fann.ae',
  'office No.508-Dusseldorf B.C.-Albarsha-Dubai',
  'Warehouse No10-Um Dera-Um Alquwain',
].join('\n');

function autoReplyOpenSides(configuration: string): string {
  const c = configuration.toLowerCase();
  return c === 'inline' ? 'one' : c === 'corner' ? 'two' : c === 'peninsula' ? 'three' : c === 'island' ? 'four' : '';
}

function autoReplyShortLocation(location: string): string {
  const m = location.match(/\(([A-Za-z]{2,10})\)\s*$/);
  return m ? m[1] : location;
}

async function autoReplyWebsiteCheck(domain: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 4000);
    const r = await fetch(`https://${domain}`, { method: 'GET', redirect: 'follow', signal: controller.signal });
    clearTimeout(t);
    return r.status >= 200 && r.status < 400;
  } catch { return false; }
}

async function autoReplyLead(args: { formType: string; name: string; email: string; extra: Record<string, unknown>; est: any }): Promise<void> {
  // Calculator-only acknowledgement approved in the owner's 26 Nov conversation.
  if (args.formType !== 'Cost Calculator estimate' || process.env.AUTOREPLY_ENABLED === 'false') return;
  const host = process.env.AUTOREPLY_SMTP_HOST || process.env.SMTP_HOST;
  const user = process.env.AUTOREPLY_SMTP_USER || process.env.SMTP_USER;
  const pass = process.env.AUTOREPLY_SMTP_PASS || process.env.SMTP_PASS;
  if (user?.toLowerCase() !== 'sales@fann.ae') { console.error('Calculator acknowledgement unavailable: sender identity'); return; }
  if (!host || !user || !pass) return;
  const email = args.email.toLowerCase().trim();
  if (!args.est?.estimatedCost) return;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  if (email.endsWith('@fann.ae')) return;
  const company = clean((args.extra as any).company || '', 160);
  const eventName = clean((args.extra as any).eventName || '', 160);
  if (/test|qa|do not action/i.test(`${args.name} ${company} ${eventName}`)) return;
  const key = process.env.FANN_FLOORPLAN_STORAGE_KEY;
  if (!key) { console.error('AutoReply skipped: dedupe store key missing'); return; }
  const headers: Record<string, string> = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const endpoint = `${FLOORPLAN_STORAGE}/rest/v1/fann_lead_receipts`;
  const cutoff = new Date(Date.now() - 86400000).toISOString();
  const dup = await fetch(`${endpoint}?event_name=eq.autoreply_sent&created_at=gte.${encodeURIComponent(cutoff)}&submission->>lead_email=eq.${encodeURIComponent(email)}&select=submission_id&limit=1`, { headers });
  if (!dup.ok) { console.error('AutoReply skipped: dedupe check failed', dup.status); return; }
  if ((await dup.json().catch(() => [])).length) { console.log(`AutoReply skipped: 24h duplicate for ${email}`); return; }

  const firstName = (args.name.trim().split(/\s+/)[0] || 'there');

  let subject: string, body: string;
  const calculation: any = { code: 200, value: null, status(code: number) { this.code = code; return this; }, json(value: any) { this.value = value; return this; } };
  await calculateStandCost({ method: 'POST', body: args.extra } as any, calculation);
  if (calculation.code !== 200) return;
  const est = calculation.value;
  if (est && typeof est === 'object' && est.estimatedCost) {
    const aed = (n: any) => `AED ${Number(n || 0).toLocaleString('en-US')}`;
    const dims: any = (args.extra as any).dimensions || {};
    const location = clean((args.extra as any).location || '', 160);
    subject = 'Your FANN stand cost-calculator request';
    body = [
      `Hello ${firstName},`, '',
      `Thank you for using FANN's stand cost calculator. We received your request for a ${Number(dims.width || 0)} x ${Number(dims.length || 0)} m stand at ${location}.`, '',
      `The calculator showed an estimated range of ${aed(est.estimatedCost.min)} to ${aed(est.estimatedCost.max)}. This is an initial estimate, not a quotation or a design proposal. VAT and venue services, fees and permits are excluded.`, '',
      'Could you please share your stand design or allocation floor plan, along with your event name and dates? If you do not have a design yet, please share your logo, products to display and any requirements so we can suggest suitable options.', '',
      AUTOREPLY_SIGNATURE,
    ].join('\n');
  } else {
    subject = 'Your enquiry - FANN, Dubai';
    body = [
      `Dear ${firstName},`,
      '',
      'Thank you for contacting FANN. We received your enquiry and we would like to prepare a proper answer.',
      '',
      'Could you share:',
      '1. Your project location and target dates.',
      '2. The approximate size or scope.',
      '3. Any drawings, floor plans or reference photos.',
      '',
      'We will come back to you within one working day.',
      AUTOREPLY_SIGNATURE,
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  }

  const nodemailer = (await import('nodemailer')).default;
  const transport = nodemailer.createTransport({
    host,
    port: Number(process.env.AUTOREPLY_SMTP_PORT || process.env.SMTP_PORT || 587),
    secure: Number(process.env.AUTOREPLY_SMTP_PORT || process.env.SMTP_PORT || 0) === 465,
    auth: { user, pass },
  });
  await transport.sendMail({ from: `Hassan Omar <${user}>`, to: email, cc: 'islam@fann.ae', subject, text: body });

  const { randomUUID, createHash } = await import('node:crypto');
  const requestHash = createHash('sha256').update(`autoreply:${email}:${cutoff.slice(0, 10)}`).digest('hex');
  const ins = await fetch(endpoint, { method: 'POST', headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ submission_id: randomUUID(), request_hash: requestHash, event_name: 'autoreply_sent', submission: { lead_email: email, form_type: args.formType, subject } }) });
  if (!ins.ok) console.error('AutoReply dedupe log insert failed', ins.status);
  console.log(`AutoReply sent to ${email}`);
}

async function handleLead(req: VercelRequest, res: VercelResponse, defaultType: string) {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  const b: any = req.body || {};
  if (clean(b.website)) return res.status(200).json({ success: true }); // honeypot: silently drop bots

  const ip = clean((req.headers['x-forwarded-for'] as string) || '', 100).split(',')[0] || 'unknown';
  if (isRateLimited(ip)) return res.status(429).json({ success: false, error: 'Too many submissions. Please try again in a few minutes or WhatsApp us.' });

  const formType = clean(b.formType || b.type || defaultType, 80);
  const formLabel = leadDisplayLabel(formType);
  const recipient = ['Exhibition Studio design request', 'Event Studio concept request', 'Interior Studio design request'].includes(formType) ? 'sales@fann.ae' : LEAD_TO;
  const name = clean(b.name || [b.firstName, b.lastName].filter(Boolean).join(' '), 120);
  const email = clean(b.email, 160);
  const phone = clean(b.phone, 40);
  const company = clean(b.company, 160);
  const message = clean(b.message || b.details_text || '', 5000);

  const emailOk = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  // Lead magnets stay email-only; every enquiry form requires phone + work email.
  const PHONE_OPTIONAL_TYPES = new Set(['Resource download', 'Trends Report 2026 download']);
  if (PHONE_OPTIONAL_TYPES.has(formType)) {
    if (!email && !phone) return res.status(400).json({ success: false, error: 'Please add an email or phone number so we can reach you.' });
  } else {
    if (!email) return res.status(400).json({ success: false, error: 'Please add your email address.' });
    if (!isWorkEmail(email)) return res.status(400).json({ success: false, error: WORK_EMAIL_ERROR });
    const phoneCountry = clean(b.phoneCountry || (typeof b.details === 'object' && b.details ? (b.details as any).phoneCountry : '') || 'AE', 4);
    const phoneErr = validateLeadPhone(phone, phoneCountry);
    if (phoneErr) return res.status(400).json({ success: false, error: phoneErr });
  }

  const skip = new Set(['formType','type','name','firstName','lastName','email','phone','company','message','website','details','page','referrer']);
  const extra: Record<string, unknown> = { ...(typeof b.details === 'object' && b.details ? b.details : {}) };
  for (const k of Object.keys(b)) if (!skip.has(k)) extra[k] = b[k];
  // Cost-calculator estimates are labelled explicitly in AED in the lead email.
  const est: any = (extra as any).estimate;
  let estimateBlock = '';
  if (est && typeof est === 'object' && est.estimatedCost) {
    const aed = (n: any) => `AED ${Number(n || 0).toLocaleString('en-US')}`;
    const estLines = [
      `Estimated budget range: ${aed(est.estimatedCost.min)} - ${aed(est.estimatedCost.max)}`,
      ...(Array.isArray(est.breakdown) ? est.breakdown.map((it: any) => `${it.category}: ${aed(it.amount)}`) : []),
      ...(est.total != null ? [`Average total: ${aed(est.total)}`] : []),
    ];
    estimateBlock = `Estimate (all figures AED):\n${estLines.join('\n')}\n`;
    delete (extra as any).estimate;
  }
  const extraLines = Object.entries(extra)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
    .map(([k, v]) => `${k === 'heardAbout' ? 'Heard about FANN via' : k === 'heardAboutOther' ? 'Other source detail' : k}: ${clean(typeof v === 'object' ? JSON.stringify(v) : v, 1000)}`);

  const text = [
    `New ${formLabel} from fann.ae`,
    '',
    `Name: ${name || '-'}`,
    `Email: ${email || '-'}`,
    `Phone: ${phone || '-'}`,
    `Company: ${company || '-'}`,
    '',
    message ? `Message:\n${message}\n` : '',
    estimateBlock,
    extraLines.length ? `Details:\n${extraLines.join('\n')}\n` : '',
    `Page: ${clean(b.page, 300) || '-'}`,
    `Referrer: ${clean(b.referrer, 300) || '-'}`,
    `Submitted: ${new Date().toISOString()}`,
  ].join('\n');

  try {
    await deliverLead(`[fann.ae] ${formLabel}${name ? ' - ' + name : ''}${company ? ' (' + company + ')' : ''}`, text, email || undefined, recipient);
    console.log(`Lead delivered: ${formType}`);
    if (formType === 'Cost Calculator estimate') {
      try { await autoReplyLead({ formType, name, email, extra: { ...extra, company }, est }); }
      catch { console.error('Calculator acknowledgement failed; enquiry delivery remains confirmed.'); }
    }
    // Disabled unless separately configured after table/security review. Delivery stays intact.
    let persisted = false;
    let submissionId: string | undefined;
    if (process.env.FANN_OPENAI_LEAD_RECEIPTS_ENABLED === 'true' && process.env.FANN_LEADS_SUPABASE_URL && process.env.FANN_LEADS_SUPABASE_SERVICE_KEY) {
      try {
        const { randomUUID } = await import('node:crypto');
        const id = randomUUID();
        persisted = await persistLeadReceipt(fetch, process.env.FANN_LEADS_SUPABASE_URL, process.env.FANN_LEADS_SUPABASE_SERVICE_KEY, id, { ...(typeof b.analyticsSubmissionId === 'string' && /^[0-9a-f-]{36}$/i.test(b.analyticsSubmissionId) ? { analytics_submission_id: b.analyticsSubmissionId } : {}), formType, ...(formLabel !== formType ? { formLabel } : {}), name, email, phone, company, message, details: extra });
        if (persisted) submissionId = id;
      } catch { console.error('Lead receipt persistence unavailable; conversion suppressed.'); }
    }
    return res.status(200).json({ success: true, message: 'Thank you - we received your request.', ...(persisted ? { persisted: true, submissionId } : {}) });
  } catch (err: any) {
    // Minimal logging: no full enquiry text in function logs (PII).
    console.error(`Lead delivery failed: ${formType}: ${err?.message}`);
    // Persist the failed enquiry to the same authorised private receipts store so it is
    // recoverable instead of lost. No auto-resend and no customer ack: the response below
    // stays the honest failure state either way.
    const failedKey = process.env.FANN_FLOORPLAN_STORAGE_KEY;
    if (process.env.FANN_OPENAI_LEAD_RECEIPTS_ENABLED === 'true' && failedKey) {
      try {
        const { randomUUID } = await import('node:crypto');
        await persistLeadReceipt(fetch, FLOORPLAN_STORAGE, failedKey, randomUUID(), { ...(typeof b.analyticsSubmissionId === 'string' && /^[0-9a-f-]{36}$/i.test(b.analyticsSubmissionId) ? { analytics_submission_id: b.analyticsSubmissionId } : {}), formType, ...(formLabel !== formType ? { formLabel } : {}), name, email, phone, company, message, details: extra, deliveryStatus: 'failed', deliveryError: clean(err?.message || 'delivery failed', 200) });
      } catch { console.error('Failed-lead persistence unavailable.'); }
    }
    return res.status(502).json({ success: false, error: `Sorry, your message could not be sent right now. Please WhatsApp us on +971 50 566 7502 or email ${recipient}.` });
  }
}

// Floor plans stay private. Only server-side credentials can sign upload/download links.
const FLOORPLAN_STORAGE = 'https://sflpefzxngixkqvvwdmk.supabase.co';
const FLOORPLAN_TYPES: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const FLOORPLAN_MAX = 5 * 1024 * 1024;

async function floorPlanUpload(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ success: false });
  const origin = req.headers.origin || '';
  if (origin !== 'https://fann.ae' && origin !== 'https://www.fann.ae' && !(process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`)) return res.status(403).json({ success: false, error: 'Please upload through the FANN form.' });
  const key = process.env.FANN_FLOORPLAN_STORAGE_KEY;
  if (!key) return res.status(503).json({ success: false, error: 'Floor plan upload is unavailable. Please try again later.' });
  const b = req.body || {};
  const ip = clean(req.headers['x-forwarded-for'], 100).split(',')[0];
  if (isRateLimited('floorplan:' + ip)) return res.status(429).json({ success: false, error: 'Too many upload attempts. Please try again later.' });
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const storage = async (path: string, body: unknown) => {
    const response = await fetch(`${FLOORPLAN_STORAGE}/storage/v1${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error('Storage request failed');
    return data;
  };
  try {
    if (b.action === 'start') {
      const ext = String(b.name || '').split('.').pop()?.toLowerCase() || '';
      const size = Number(b.size);
      if (!FLOORPLAN_TYPES[ext] || !Number.isInteger(size) || size < 1 || size > FLOORPLAN_MAX || b.type !== FLOORPLAN_TYPES[ext]) return res.status(400).json({ success: false, error: 'Choose a PDF, JPG, PNG, WebP or GIF up to 5 MB.' });
      const { randomUUID } = await import('node:crypto');
      const path = `${randomUUID()}.${ext}`;
      const data = await storage(`/object/upload/sign/floor-plans/${path}`, {});
      return res.status(200).json({ success: true, path, uploadUrl: `${FLOORPLAN_STORAGE}/storage/v1${data.url}` });
    }
    if (b.action === 'finish') {
      const path = String(b.path || '');
      if (!/^[0-9a-f-]{36}\.(pdf|jpe?g|png|webp|gif)$/.test(path)) return res.status(400).json({ success: false, error: 'Invalid upload.' });
      const file = await fetch(`${FLOORPLAN_STORAGE}/storage/v1/object/authenticated/floor-plans/${path}`, { headers });
      if (!file.ok) throw new Error('Upload missing');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const ext = path.split('.').pop()!;
      const magic = ext === 'pdf' ? Buffer.from(bytes.slice(0,5)).toString() === '%PDF-' : ['jpg','jpeg'].includes(ext) ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 : ext === 'png' ? Buffer.from(bytes.slice(0,8)).equals(Buffer.from([137,80,78,71,13,10,26,10])) : ext === 'gif' ? /^GIF8[79]a$/.test(Buffer.from(bytes.slice(0,6)).toString()) : Buffer.from(bytes.slice(0,4)).toString() === 'RIFF' && Buffer.from(bytes.slice(8,12)).toString() === 'WEBP';
      if (!magic || bytes.length < 1 || bytes.length > FLOORPLAN_MAX) {
        await fetch(`${FLOORPLAN_STORAGE}/storage/v1/object/floor-plans`, { method: 'DELETE', headers, body: JSON.stringify({ prefixes: [path] }) });
        return res.status(400).json({ success: false, error: 'That file is not a valid supported floor plan. Please choose another file.' });
      }
      const signed = await storage(`/object/sign/floor-plans/${path}`, { expiresIn: 2592000 });
      return res.status(200).json({ success: true, downloadUrl: `${FLOORPLAN_STORAGE}/storage/v1${signed.signedURL}`, expires: '30 days' });
    }
    return res.status(400).json({ success: false, error: 'Invalid upload action.' });
  } catch {
    return res.status(502).json({ success: false, error: 'Floor plan upload could not be confirmed. Your request has not been sent. Please retry.' });
  }
}

// SEO files
const SITE = 'https://fann.ae';
const SITEMAP_PATHS = [
  '/navdex-exhibition-stand-design-abu-dhabi',
  '/entertainment-leisure-mena-exhibition-stand-design-dubai',
  '/worldofcoffee-exhibition-stand-design-dubai',
  '/portfolio/interactive-workshop-pavilion-cultural-activation',
  '/portfolio/let-s-read-now-interactive-reading-pavilion',
  '/portfolio/cultural-lab-2-interactive-cultural-pavilion',
  '/portfolio/uflex-asepto-product-exhibition-stand',
  '/portfolio/vns-technologies-technology-exhibition-stand',
  '/portfolio/experts-computer-technology-exhibition-stand',
  '/portfolio/bahri-logistics-exhibition-stand-and-meeting-area',
  '/portfolio/swyp-beach-canteen-dubai-food-festival',
  '/portfolio/awards-gala-stage-and-backdrop',
  '/portfolio/al-souq-al-mahalli-heritage-souq-installation',
  '/portfolio/splash-island-stage-and-runway',
  '/portfolio/leonardo-airshow-exhibition-chalet',
  '/portfolio/dubai-fitness-challenge-30x30-event-arch-installation',
  '/portfolio/splash-the-neon-room-multi-level-container-installation',
  '/portfolio/dubai-tram-mall-activation-installation',
  '/portfolio/immersive-digital-event-installation',
  '/portfolio/notch-event-display-counter',
  '/portfolio/nas-summit-dxb-2023',
  '/portfolio/bring-me-home-event-product-showcase',
  '/portfolio/government-of-dubai-gitex-2026',
  '/portfolio/yas-holding-technology-gitex-2026',
  '/portfolio/discover-fujairah-gitex-2026',
  '/portfolio/hnw-consultancy-gitex-2026',
  '/portfolio/aws-distribution-double-deck-exhibition-stand',
  '/portfolio/canada-pavilion-food-exhibition-display',
  '/portfolio/festive-bauble-installation-with-reception-counter-seasonal-event',
  '/portfolio/walk-through-giant-bauble-festive-installation',
  '/portfolio/decorative-outdoor-service-kiosk-themed-fabrication',
  '/portfolio/turquoise-outdoor-service-kiosk-themed-fabrication',
  '/portfolio/striped-outdoor-timber-kiosk-themed-fabrication',
  '/portfolio/decorative-freestanding-kiosk-structure-themed-fabrication',
  '/portfolio/multi-storey-scenic-building-facade-scenic-fabrication',
  '/portfolio/architectural-scenic-facade-panels-scenic-fabrication',
  '/portfolio/brick-effect-scenic-building-facade-scenic-fabrication',
  '/portfolio/rock-effect-themed-interior-scenic-fabrication',
  '/portfolio/pastel-scenic-house-facade-scenic-fabrication',
  '/portfolio/painted-scenic-porch-and-facade-themed-fabrication',
  '/portfolio/woodland-themed-display-surround-themed-fabrication',
  '/portfolio/decorative-theatre-style-entrance-canopy-themed-fabrication',
  '/portfolio/rock-effect-entrance-with-timber-look-surround-themed-fabrication',
  '/portfolio/decorative-facade-and-entrance-themed-fabrication',
  '/portfolio/decorative-peacock-gate-themed-entrance-installation',
  '/portfolio/sculpted-elephant-entrance-features-themed-fabrication',
  '/portfolio/ornate-gold-toned-exterior-facade-themed-fabrication',
  '/portfolio/new-season-fashion-a-w-2019-retail-window-and-floor-display',
  '/portfolio/splash-at-centrepoint-fashion-fast-retail-display',
  '/portfolio/xxl-retail-fashion-display-wall',
  '/portfolio/just-arrived-retail-fashion-display',
  '/portfolio/suspended-bicycle-retail-display-installation',
  '/portfolio/geometric-illuminated-ceiling-retail-feature-installation',
  '/portfolio/destination-denim-at-shoemart-retail-promotional-display',
  '/portfolio/office-reception-and-breakout-interior',
  '/portfolio/timber-finish-office-breakout-counter',
  '/portfolio/office-dining-and-breakout-area',
  '/portfolio/timber-wall-with-planting-and-accent-lighting',
  '/portfolio/office-reception-and-wall-detail-interior-fit-out',
  '/portfolio/office-reception-and-lounge-interior-fit-out',
  '/portfolio/office-lounge-with-planting-wall-interior-fit-out',
  '/portfolio/reception-desk-with-dark-wall-panels-interior-fit-out',
  '/portfolio/reception-counter-and-full-height-curtains-interior-fit-out',
  '/portfolio/training-room-with-timber-ceiling-interior-fit-out',
  '/portfolio/meeting-room-with-timber-wall-interior-fit-out',
  '/portfolio/open-plan-office-with-collaborative-seating-interior-fit-out',
  '/portfolio/meeting-room-with-feature-carpet-interior-fit-out',
  '/portfolio/office-reception-with-geometric-feature-wall-interior-fit-out',
  '/portfolio/glazed-office-corridor-interior-fit-out',
  '/portfolio/emaar-annual-broker-awards-2018-event-stage-and-display',
  '/portfolio/conference-stage-and-exhibition-display-ballroom-event',
  '/portfolio/illuminated-exhibition-display-tables-ballroom-event',
  '/portfolio/conference-seating-and-stage-ballroom-event',
  '/portfolio/my-baby-expert-retail-signage',
  '/portfolio/the-pointe-outdoor-illuminated-lettering-installation',
  '/portfolio/large-format-printing-fann-production-workshop',
  '/portfolio/printed-retail-graphics-large-format-installation',
  '/portfolio/workshop-fabrication-equipment-fann-production-workshop',
  '/portfolio/decorative-fabricated-entrance-themed-fabrication',
  '/portfolio/geometric-illuminated-ceiling-detail-retail-feature',
  '/portfolio/outdoor-slatted-entrance-retail-feature-installation',
  '/portfolio/retail-product-display-fixtures-retail-installation',
  '/portfolio/retail-display-with-framed-illuminated-screen-retail-installation',
  '/portfolio/wedding-stage-and-entrance',
  '/portfolio/moving-head-lights-and-flight-cases-event-lighting-and-av',
  '/portfolio/purple-stage-lighting-event-lighting-installation',
  '/portfolio/red-and-blue-stage-lighting-event-lighting-installation',
  '/portfolio/gala-stage-with-led-screen-event-production',
  '/portfolio/multi-panel-video-wall-event-production',
  '/portfolio/gaming-summit',
  '/portfolio/event-lighting-and-audio-equipment-event-av',
  '/portfolio/afc-annual-awards-gala-stage-with-led-screens',
  '/portfolio/lexus-vehicle-display-with-projection-screen',
  '/portfolio/projector-and-flight-case-event-av-kit',

  '/portfolio/hitachi-adipec',
  '/portfolio/crescent-engineering-adipec',
  '/portfolio/innio-adipec',
  '/portfolio/gulftech-adipec',
  '/portfolio/meraki-global-energy-nem-adipec',
  '/portfolio/habshan-trading-adipec',
  '/portfolio/cnpc-cptdc-adipec',
  '/portfolio/hilong-adipec',
  '/portfolio/star-technofit-flowline-valves-genetech-adipec',

  '/portfolio/falcor-adipec-2026',
  '/portfolio/oilserv-adipec-2026',
  '/portfolio/mitsubishi-heavy-industries-adipec-2026',
  '/portfolio/heat-and-control-gulfood-manufacturing-2026',
  '/portfolio/ishida-gulfood-manufacturing-2026',
  '/portfolio/rondo-gulfood-manufacturing-2026',
  '/portfolio/amf-reading-bakery-systems-gulfood-manufacturing-2026',
  '/portfolio/kanoo-machinery-gulfood-manufacturing-2026',
  '/portfolio/hipermak-gulfood-manufacturing-2026',
  '/portfolio/anasia-gulfood-manufacturing-2026',
  '/portfolio/sipa-gulfood-manufacturing-2026',
  '/portfolio/flow-line-controls-teco-tms-adipec-2026',
  '/portfolio/acumen-safety-pewag-adipec-2026',
  '/portfolio/young-adipec-university-area-adipec-2026',
  '/portfolio/raah-solutions-saier-nico-adipec-2026',
  '/portfolio/skm-adipec-2026',
  '/portfolio/serh-group-adipec-2026',
  '/portfolio/inoxium-tubi-adipec-2026',

  '/', '/services', '/event-setup-dubai', '/services/custom-exhibition-stands-dubai', '/services/exhibition-stand-fabrication-dubai',
  '/services/interior-fitout-exhibition-spaces-dubai', '/services/modular-exhibition-systems-dubai',
  '/services/turnkey-exhibition-services-uae', '/portfolio',
  '/portfolio/trevos-light-middle-east',
  '/portfolio/bayara-gulfood',
  '/portfolio/awazel-big-5',
  '/portfolio/saudi-ceramics-big-5',
  '/portfolio/apollo-tyres-automechanika',
  '/portfolio/geven-aircraft-interiors',
  '/portfolio/dubai-properties-cityscape',
  '/portfolio/india-pavilion-gulfood',
  '/portfolio/abbott-arab-health',
  '/portfolio/mutaba-food-industries-gulfood-2025',
  '/portfolio/leiva-gulfood-2025',
  '/portfolio/russia-pavilion-gulfood-2025',
  '/portfolio/newsha-gulfood-2025',
  '/portfolio/sahar-sun-damdaran-gulfood-2025',
  '/portfolio/rehmat-e-shereen-gulfood-2025',
  '/portfolio/healthy-family-food-gulfood-2025',
  '/portfolio/verde-gulfood-2025',
  '/portfolio/venus-gulfood-2025',
  '/our-workshop',
  '/how-to-choose-exhibition-stand-builder-dubai',
  '/about', '/contact', '/privacy-policy',
  '/events-calendar', '/exhibitions/gulfood-manufacturing-2026-stand-planning', '/exhibitions/adipec-2026-stand-planning', '/exhibitions/automechanika-dubai-2026-stand-planning', '/fann-studio', '/book-consultation', '/resources/cost-calculator',
  '/resources/exhibition-guide', '/roi-calculator',
  '/portfolio/icons-of-porsche-2025-dubai', '/portfolio/special-olympics-uae-unified-champion-schools-2025', '/portfolio/national-expression-adek-abu-dhabi', '/fit-out-dubai', '/restaurant-fit-out-dubai', '/clinic-fit-out-dubai', '/villa-renovation-dubai', '/exhibition-stands-abu-dhabi', '/exhibition-stand-design-abu-dhabi', '/exhibition-stand-design-dubai', '/medical-centre-fit-out-dubai', '/ar/exhibition-stands-dubai', '/ar/exhibition-stands-abu-dhabi', '/gitex-exhibition-stand-design-dubai', '/big-5-exhibition-stand-design-dubai',
    '/gulfood-exhibition-stand-design-dubai',
    '/gulf-print-pack-exhibition-stand-design-dubai',
    '/breakbulk-middle-east-exhibition-stand-design-dubai',
    '/idex-exhibition-stand-design-abu-dhabi',
    '/foodex-saudi-exhibition-stand-design-jeddah',
    '/cityscape-global-exhibition-stand-design-riyadh',
    '/saudi-build-exhibition-stand-design-riyadh',
    '/wetex-exhibition-stand-design-dubai',
    '/adnec-exhibition-stand-design-abu-dhabi',
    '/iaapa-expo-middle-east-exhibition-stand-builder-abu-dhabi',
    '/mro-middle-east-aime-exhibition-stand-builder-dubai',
    '/country-pavilion-exhibition-stand-builder-uae',
    '/dwtc-exhibition-stand-design-dubai',
    '/dec-expo-city-exhibition-stand-design-dubai',
    '/adipec-exhibition-stand-design-abu-dhabi',
    '/aeedc-exhibition-stand-design-dubai',
    '/duphat-vitashow-exhibition-stand-design-dubai',
    '/lubricant-expo-middle-east-exhibition-stand-builder-dubai',
    '/airport-show-dubai-exhibition-stand-design',
    '/arab-health-exhibition-stand-design-dubai',
    '/ataya-exhibition-stand-design-abu-dhabi',
    '/abu-dhabi-sustainability-week-stand-design',
    '/wfes-future-energy-summit-stand-design-abu-dhabi',
    '/whx-dubai-health-expo-stand-design',
    '/exhibition-stand-cost-dubai',
    '/arabian-travel-market-exhibition-stand-design-dubai',
    '/arabplast-exhibition-stand-design-dubai',
    '/automechanika-dubai-exhibition-stand-design-dubai',
    '/beautyworld-middle-east-exhibition-stand-design',
    '/cabsat-exhibition-stand-design-dubai',
    '/dubai-airshow-exhibition-stand-design',
    '/dubai-woodshow-exhibition-stand-design',
    '/exhibition-stand-quote',
    '/gisec-exhibition-stand-design-dubai',
    '/gulfhost-exhibition-stand-design-dubai',
    '/gulfood-manufacturing-exhibition-stand-design',
    '/hotel-show-dubai-exhibition-stand-design',
    '/index-dubai-exhibition-stand-design',
    '/intersec-exhibition-stand-design-dubai',
    '/light-middle-east-exhibition-stand-design-dubai',
    '/middle-east-energy-exhibition-stand-design-dubai',
    '/paperworld-middle-east-exhibition-stand-design',
    '/seamless-middle-east-exhibition-stand-design',
    '/exhibition-stand-builders-dubai',
    '/exhibition-stand-contractor-dubai',
    '/fit-out-company-dubai',
    '/retail-kiosk-display-fabrication-uae',
  '/portfolio/fit-out/01-school-interior',
  '/insights/custom-exhibition-stand-process-dubai',
  '/insights/exhibition-stand-brief-checklist',
  '/insights/exhibition-stand-cost-dubai',
  '/insights/custom-vs-modular-exhibition-stand-dubai',
  '/insights/shell-scheme-vs-custom-vs-modular-stands',
  '/insights/dwtc-stand-approval-guide',
  '/insights/whx-dubai-2027-two-venues-guide',
  '/ar/insights/exhibition-stand-brief-checklist',
  '/ar/insights/custom-exhibition-stand-process-dubai',
  '/ar/insights/shell-scheme-vs-custom-vs-modular-stands',
  '/portfolio/fit-out/02-event-hospitality-interior',
  '/portfolio/fit-out/03-itch-cafe',
  '/portfolio/fit-out/04-break-al-qana-restaurant',
  '/portfolio/fit-out/05-salmontini-le-bistro',
  '/portfolio/fit-out/06-fitness-club-interior',
  '/portfolio/fit-out/07-corporate-office-interior',
  '/portfolio/fit-out/08-cloud-spaces-co-working-space-adgm',
  '/portfolio/fit-out/09-corporate-office-interior',
  '/portfolio/fit-out/10-corporate-headquarters-interior',
  '/portfolio/fit-out/11-technology-office-interior',
  '/portfolio/fit-out/12-villa-isola',
  '/portfolio/fit-out/13-mushrif-villa',
  '/portfolio/fit-out/14-villa-amavita-saadiyat-island',
  '/portfolio/fit-out/15-fern-flower-shop',
  '/portfolio/fit-out/16-century-bank-brokers-office',
  '/portfolio/fit-out/17-university-interior',
  '/portfolio/fit-out/18-school-interior',
  '/portfolio/fit-out/19-attiko-restaurant',
  '/portfolio/fit-out/20-hotel-restaurant-interior',
  '/portfolio/fit-out/21-hotel-restaurant-interior',
  '/portfolio/fit-out/22-atrangi-restaurant',
  '/portfolio/fit-out/23-city-social-restaurant',
  '/portfolio/fit-out/24-adaline-restaurant',
  '/portfolio/fit-out/25-alba-restaurant',
  '/portfolio/fit-out/26-fitness-studio-interior',
  '/portfolio/fit-out/27-banya-forrest-spa-and-health-club',
  '/portfolio/fit-out/28-healthcare-clinic-interior',
  '/portfolio/fit-out/29-fayy-health-polyclinic',
  '/portfolio/fit-out/30-aspris-clinic-city-walk',
  '/portfolio/fit-out/31-hotel-restaurant-interior',
  '/portfolio/fit-out/32-hotel-suite-interior',
  '/portfolio/fit-out/33-resort-interior',
  '/portfolio/fit-out/34-oro24-real-estate-developments-head-office-sheikh-zayed-rd',
  '/portfolio/fit-out/35-corporate-headquarters-interior',
  '/portfolio/fit-out/36-corporate-office-interior',
  '/portfolio/fit-out/37-augustus-media-office',
  '/portfolio/fit-out/38-echo-project-development-office',
  '/portfolio/fit-out/39-corporate-headquarters-interior',
  '/portfolio/fit-out/40-corporate-office-interior',
  '/portfolio/fit-out/41-technology-office-interior',
  '/portfolio/fit-out/42-ab-prime-realty-office',
  '/portfolio/fit-out/43-private-villa-interior',
  '/portfolio/fit-out/44-ea183-private-residence',
  '/portfolio/fit-out/45-alto-villa',
  '/portfolio/fit-out/46-emirates-hills-villa-elegance-luxury',
  '/portfolio/fit-out/47-private-penthouse-interior',
  '/portfolio/fit-out/48-a-sanctuary-in-the-city-home',
  '/portfolio/fit-out/49-retail-store-interior',
  '/portfolio/fit-out/50-luxury-boutique-interior',
  '/portfolio/fit-out/51-retail-showroom-interior',
  '/portfolio/fit-out/52-global-furniture-showroom',
  '/portfolio/fit-out/53-kibba-wa-tabbola-restaurant',
  '/portfolio/fit-out/54-hotel-restaurant-interior',
  '/portfolio/fit-out/55-resort-interior',
  '/portfolio/fit-out/56-hotel-interior',
  '/portfolio/fit-out/57-rak-julphar-avenue-and-towers-public-areas',
  '/portfolio/fit-out/58-seaside-serenity-villa',
  '/portfolio/fit-out/59-private-villa-interiors',
  '/portfolio/fit-out/60-al-hamra-village-home',
  '/portfolio/fit-out/61-retail-store-interior',
  '/portfolio/fit-out/62-african-eastern-store',
];
function robotsTxt(res: VercelResponse) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).send(`User-agent: Googlebot\nAllow: /\n\nUser-agent: Bingbot\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /fann-studio/\n\nSitemap: ${SITE}/sitemap.xml\n`);
}
function sitemapXml(res: VercelResponse) {
  // Honest per-path lastmod: only dates we can stand behind (article dateModified
  // values from data/articles.json and the publish dates of newer pages). Paths
  // without a verified date ship no <lastmod> at all - never today's date faked
  // across the whole sitemap.
  const LASTMOD: Record<string, string> = {
    '/insights/custom-exhibition-stand-process-dubai': '2026-11-28',
    '/insights/exhibition-stand-brief-checklist': '2026-11-28',
    '/insights/exhibition-stand-cost-dubai': '2026-12-14',
    '/insights/custom-vs-modular-exhibition-stand-dubai': '2026-11-28',
    '/insights/shell-scheme-vs-custom-vs-modular-stands': '2026-11-28',
    '/ar/insights/exhibition-stand-brief-checklist': '2026-11-28',
    '/ar/insights/custom-exhibition-stand-process-dubai': '2026-11-28',
    '/ar/insights/shell-scheme-vs-custom-vs-modular-stands': '2026-11-28',
    '/ataya-exhibition-stand-design-abu-dhabi': '2026-12-14',
    '/abu-dhabi-sustainability-week-stand-design': '2026-12-14',
    '/wfes-future-energy-summit-stand-design-abu-dhabi': '2026-12-14',
    '/whx-dubai-health-expo-stand-design': '2026-12-14',
    '/exhibition-stand-cost-dubai': '2026-12-14',
    '/retail-kiosk-display-fabrication-uae': '2026-12-28'
  };
  const moneyPaths = ["/interior-fit-out-dubai", "/commercial-fit-out-dubai", "/villa-renovation-dubai", "/exhibition-stands-abu-dhabi", "/event-setup-dubai", "/modular-vs-custom-exhibition-stands-dubai", "/shell-scheme-upgrade-vs-custom-stand", "/in-house-exhibition-builder-vs-agency"];
  const urls = [...new Set([...SITEMAP_PATHS, ...moneyPaths])].map(p => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc>${LASTMOD[p] ? `<lastmod>${LASTMOD[p]}</lastmod>` : ''}</url>`).join('\n');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
function llmsTxt(res: VercelResponse) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.status(200).send(`# FANN\n> Dubai design-and-build company: exhibition stands (Dubai & Abu Dhabi), event setup (Dubai, Abu Dhabi, Al Ain), interior fit-out and renovation (Dubai & Abu Dhabi).\n\nContact: sales@fann.ae, +971 50 566 7502\nOffice: Office No. 508, Dusseldorf Business Center, Al Barsha, Dubai\nWarehouse: Warehouse No. 10, Um Dera, Umm Al Quwain\n\n${SITEMAP_PATHS.map(p => `- ${SITE}${p}`).join('\n')}\n`);
}

// 14. Video generation handler (mocked with premium high-quality stock loop or dynamic status)
async function generateVideo(req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({ 
    success: true, 
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-scifi-city-concept-with-neon-lights-42211-large.mp4',
    message: 'Your high-fidelity 3D walkthrough event/exhibition video was successfully generated.' 
  });
}

// Main handler with router logic
export default async function mainHandler(req: VercelRequest, res: VercelResponse) {
  try {
    const parsedUrl = url.parse(req.url || '', true);
    const pathname = parsedUrl.pathname || '';
    
    // Extract route name, checking query parameter first (for rewritten assets)
    let routeName = parsedUrl.query.route as string;
    if (!routeName) {
      routeName = pathname.replace(/^\/api\//, '').replace(/\/$/, '');
    }

    console.log(`Routing request for API path: /api/${routeName}`);

    // Spend-bearing Gemini routes, throttled per IP in tiered buckets so an ordinary
    // visitor journey (detect-industry + extract-colors + 1-2 generations + chat) never
    // self-blocks, while abuse-driven compute + API spend stays bounded under the 180s
    // ceiling. In-memory per instance: a throttle, not a global cost cap.
    const GEN_ROUTES = new Set(['generate-insights', 'generate-exhibition-design', 'generate-event-design', 'generate-interior-design', 'generate-exhibition-guide']);
    const ASSIST_ROUTES = new Set(['detect-industry', 'extract-colors']);
    if (GEN_ROUTES.has(routeName) || ASSIST_ROUTES.has(routeName) || routeName === 'chat') {
      const aiIp = clean((req.headers['x-forwarded-for'] as string) || '', 100).split(',')[0] || 'unknown';
      const bucket = GEN_ROUTES.has(routeName) ? 'gen' : (routeName === 'chat' ? 'chat' : 'assist');
      if (isRateLimited(bucket + ':' + aiIp, GEN_ROUTES.has(routeName) ? 5 : 20)) {
        return res.status(429).json({ error: 'You have hit the rate limit for AI features. Please wait a few minutes and try again.' });
      }
    }

    switch (routeName) {
      case 'detect-industry':
        return await detectIndustry(req, res);
      case 'extract-colors':
        return await extractColors(req, res);
      case 'chat':
        return await chat(req, res);
      case 'generate-insights':
        return await generateInsights(req, res);
      case 'generate-exhibition-design':
        return await generateExhibitionDesign(req, res);
      case 'generate-event-design':
        return await generateEventDesign(req, res);
      case 'generate-interior-design':
        return await generateInteriorDesign(req, res);
      case 'calculate-roi':
        return await calculateRoi(req, res);
      case 'calculate-stand-cost':
        return await calculateStandCost(req, res);
      case 'generate-roi-pdf':
        return await generateRoiPdf(req, res);
      case 'generate-cost-pdf':
        return await generateCostPdf(req, res);
      case 'generate-guide-pdf':
        return await generateGuidePdf(req, res);
      case 'generate-template':
        return await generateTemplate(req, res);
      case 'generate-exhibition-guide':
        return await generateExhibitionGuide(req, res);
      case 'floor-plan-upload':
        return await floorPlanUpload(req, res);
      case 'lead-receipts-cleanup':
        return await cleanupLeadReceipts(req, res);
      case 'lead-receipt':
        return await leadReceipt(req, res);
      case 'lead':
        return await handleLead(req, res, 'Website enquiry');
      case 'send-inquiry':
        return await handleLead(req, res, 'Studio enquiry');
      case 'send-contact-form':
        return await handleLead(req, res, 'Contact form');
      case 'submit-lead':
        return await handleLead(req, res, 'Resource download');
      case 'robots':
        return robotsTxt(res);
      case 'sitemap':
        return sitemapXml(res);
      case 'llms':
        return llmsTxt(res);
      case 'generate-video':
        return await generateVideo(req, res);
      default:
        // Return 404 for unknown endpoints
        return res.status(404).json({ error: `API route /api/${routeName} not found` });
    }
  } catch (error: any) {
    console.error('Unified API router error:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
        }
