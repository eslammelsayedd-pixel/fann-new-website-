export const fabricationBriefLabel = 'Email a fabrication brief';
export const fabricationDesignLabel = 'Need a design? Request concepts';
export const fabricationSalesEmail = 'sales@fann.ae';

const subject = 'UAE agency fabrication brief';
const body = [
  'Hello FANN,',
  '',
  'We have an existing stand design and would like a UAE fabrication quote.',
  '',
  'Show, venue and opening date:',
  'Stand dimensions and open sides:',
  'Drawing revision or BOQ available:',
  'Finishes, graphics and who supplies them:',
  'Build-up and dismantling dates:',
  'Local work to include and quote deadline:',
  'Any confidentiality or client-contact terms to agree first:',
].join('\r\n');

export const fabricationBriefHref = `mailto:${fabricationSalesEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
