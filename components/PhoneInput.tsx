import React, { useState } from 'react';
import { describeLeadPhone } from '../lib/leadValidation';

// Compact country selector + phone input. The selected country supplies the
// default region for validation so foreign visitors typing a LOCAL number
// (e.g. a German "0151 ..." without +49) are validated against their own
// country's rules, not misclassified as UAE. Numbers typed with a leading
// "+<code>" always validate against their own country regardless.
export const PHONE_COUNTRIES: { code: string; name: string; dial: string }[] = [
  { code: 'AE', name: 'UAE', dial: '+971' },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966' },
  { code: 'QA', name: 'Qatar', dial: '+974' },
  { code: 'BH', name: 'Bahrain', dial: '+973' },
  { code: 'KW', name: 'Kuwait', dial: '+965' },
  { code: 'OM', name: 'Oman', dial: '+968' },
  { code: 'EG', name: 'Egypt', dial: '+20' },
  { code: 'JO', name: 'Jordan', dial: '+962' },
  { code: 'LB', name: 'Lebanon', dial: '+961' },
  { code: 'IN', name: 'India', dial: '+91' },
  { code: 'PK', name: 'Pakistan', dial: '+92' },
  { code: 'PH', name: 'Philippines', dial: '+63' },
  { code: 'CN', name: 'China', dial: '+86' },
  { code: 'JP', name: 'Japan', dial: '+81' },
  { code: 'KR', name: 'South Korea', dial: '+82' },
  { code: 'HK', name: 'Hong Kong', dial: '+852' },
  { code: 'TW', name: 'Taiwan', dial: '+886' },
  { code: 'SG', name: 'Singapore', dial: '+65' },
  { code: 'MY', name: 'Malaysia', dial: '+60' },
  { code: 'ID', name: 'Indonesia', dial: '+62' },
  { code: 'TH', name: 'Thailand', dial: '+66' },
  { code: 'VN', name: 'Vietnam', dial: '+84' },
  { code: 'BD', name: 'Bangladesh', dial: '+880' },
  { code: 'GB', name: 'United Kingdom', dial: '+44' },
  { code: 'IE', name: 'Ireland', dial: '+353' },
  { code: 'DE', name: 'Germany', dial: '+49' },
  { code: 'FR', name: 'France', dial: '+33' },
  { code: 'IT', name: 'Italy', dial: '+39' },
  { code: 'ES', name: 'Spain', dial: '+34' },
  { code: 'NL', name: 'Netherlands', dial: '+31' },
  { code: 'CH', name: 'Switzerland', dial: '+41' },
  { code: 'TR', name: 'Turkiye', dial: '+90' },
  { code: 'PL', name: 'Poland', dial: '+48' },
  { code: 'SE', name: 'Sweden', dial: '+46' },
  { code: 'NO', name: 'Norway', dial: '+47' },
  { code: 'ZA', name: 'South Africa', dial: '+27' },
  { code: 'BR', name: 'Brazil', dial: '+55' },
  { code: 'US', name: 'United States', dial: '+1' },
  { code: 'CA', name: 'Canada', dial: '+1' },
  { code: 'AU', name: 'Australia', dial: '+61' },
  { code: 'OTHER', name: 'Other (type + code)', dial: '+' },
];

interface PhoneInputProps {
  name?: string;
  id?: string;
  countryName?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCountryChange?: (country: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;      // tel input classes
  selectClassName?: string;
  wrapperClassName?: string;
  lang?: 'en' | 'ar';
}

const PhoneInput: React.FC<PhoneInputProps> = ({
  name = 'phone', id, countryName = 'phoneCountry', value, onChange, onCountryChange,
  required = false, placeholder = '50 123 4567', className = '', selectClassName = '', wrapperClassName = '', lang = 'en',
}) => {
  const [country, setCountry] = useState('AE');
  const [typed, setTyped] = useState('');
  const selectCountry = (c: string) => { setCountry(c); onCountryChange?.(c); };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { setTyped(e.target.value); onChange?.(e); };
  const current = value !== undefined ? value : typed;
  const check = describeLeadPhone(current, country);
  const ar = lang === 'ar';
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  const englishPhonePlaceholder = country === 'AE' ? placeholder : country === 'OTHER' ? 'Enter + country code and number' : 'Enter national phone number';
  const phonePlaceholder = ar ? (country === 'AE' ? placeholder : country === 'OTHER' ? 'أدخل رمز الدولة (+) والرقم' : 'أدخل رقم الهاتف المحلي') : englishPhonePlaceholder;
  let hint = '';
  if (check.valid && check.actualCountry) {
    const actualName = names.of(check.actualCountry) || check.actualCountry;
    if (country === 'OTHER') hint = ar ? `سيُحفظ الرقم بصيغة ${check.international} (${actualName}).` : `Will be saved as ${check.international} (${actualName}).`;
    else if (check.actualCountry !== country) hint = ar ? `يبدو أن هذا الرقم من ${actualName}: ${check.international}.` : `This looks like a ${actualName} number: ${check.international}.`;
  }
  return (
    <div className={wrapperClassName}>
      <div className="flex gap-2">
        <select value={country} onChange={e => selectCountry(e.target.value)} aria-label={ar ? "رمز الدولة" : "Country code"} className={selectClassName || className.replace(/pl-\d+/g, 'pl-2')} style={selectClassName ? undefined : { width: '7.5rem', flexShrink: 0 }}>
          {PHONE_COUNTRIES.map(c => <option key={c.code} value={c.code}>{ar ? (c.code === 'OTHER' ? 'أخرى (اكتب الرمز +)' : names.of(c.code) || c.name) : c.name} {c.dial}</option>)}
        </select>
        <input type="tel" dir={ar ? 'ltr' : undefined} onInvalid={ar ? e => e.currentTarget.setCustomValidity('رقم الهاتف مطلوب.') : undefined} onInput={ar ? e => e.currentTarget.setCustomValidity('') : undefined} id={id ?? name} autoComplete="tel" name={name} value={value} onChange={handleChange} required={required} placeholder={phonePlaceholder} className={className} style={{ minWidth: 0 }} />
        <input type="hidden" name={countryName} value={country} />
      </div>
      {hint && <p className="text-xs text-fann-gold mt-1">{hint}</p>}
    </div>
  );
};
export default PhoneInput;
