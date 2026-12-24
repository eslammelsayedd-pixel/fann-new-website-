// Direct the exhibition buyer to the existing dedicated brief form, without
// changing the generic event/fit-out enquiry routes or the offer's terms.
export const EXHIBITION_QUOTE_PATH = '/exhibition-stand-quote';
export function isExhibitionConversionPath(pathname: string): boolean {
  if (pathname === '/') return true;
  if (pathname === EXHIBITION_QUOTE_PATH) return true;
  if (/fit.?out|renovation|interior|restaurant|clinic|medical.centre|event.setup|fabrication/i.test(pathname)) return false;
  return /exhibition|stand|shell-scheme|events-calendar|^\/exhibitions\//i.test(pathname) &&
    !/^\/fann-studio/.test(pathname) && !/^\/portfolio\//.test(pathname);
}
