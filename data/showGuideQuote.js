// Only known show guides may prefill the stand brief. Do not use campaign parameters
// for internal navigation: preserve the visitor's existing acquisition source.
export const SHOW_GUIDES = Object.freeze({
  "/intersec-exhibition-stand-design-dubai": "Intersec 2027",
  "/light-middle-east-exhibition-stand-design-dubai": "Light + Intelligent Building Middle East 2027",
  "/gulf-print-pack-exhibition-stand-design-dubai": "Gulf Print & Pack 2027",
  "/wfes-future-energy-summit-stand-design-abu-dhabi": "World Future Energy Summit 2027",
  "/entertainment-leisure-mena-exhibition-stand-design-dubai": "Entertainment & Leisure MENA 2027",
  "/aeedc-exhibition-stand-design-dubai": "AEEDC Dubai 2027",
  "/idex-exhibition-stand-design-abu-dhabi": "IDEX 2027",
  "/navdex-exhibition-stand-design-abu-dhabi": "NAVDEX 2027",
  "/whx-dubai-health-expo-stand-design": "WHX Dubai 2027",
  "/worldofcoffee-exhibition-stand-design-dubai": "World of Coffee Dubai 2027",
  "/breakbulk-middle-east-exhibition-stand-design-dubai": "Breakbulk Middle East 2027",
  "/mro-middle-east-aime-exhibition-stand-builder-dubai": "MRO Middle East & AIME 2027",
  "/gulfood-exhibition-stand-design-dubai": "Gulfood 2027",
  "/arabplast-exhibition-stand-design-dubai": "ArabPlast 2027",
  "/iaapa-expo-middle-east-exhibition-stand-builder-abu-dhabi": "IAAPA Expo Middle East 2027",
  "/middle-east-energy-exhibition-stand-design-dubai": "Middle East Energy 2027",
  "/duphat-vitashow-exhibition-stand-design-dubai": "DUPHAT / VitaShow 2027",
  "/lubricant-expo-middle-east-exhibition-stand-builder-dubai": "Lubricant Expo Middle East 2027"
});
export function quotePathForShowGuide(route, defaultPath = '/exhibition-stand-quote') {
  return defaultPath === '/exhibition-stand-quote' && Object.hasOwn(SHOW_GUIDES, route)
    ? '/exhibition-stand-quote?guide=' + encodeURIComponent(route)
    : defaultPath;
}
export function readShowGuide(search) {
  const route = new URLSearchParams(search).get('guide');
  return route && Object.hasOwn(SHOW_GUIDES, route) ? { route, show: SHOW_GUIDES[route] } : null;
}
