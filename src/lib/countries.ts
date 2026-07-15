export type CountryOption = {
  name: string
  dialingCode: string
  isoCode: string
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { name: 'Argentina', dialingCode: '+54', isoCode: 'AR' },
  { name: 'Australia', dialingCode: '+61', isoCode: 'AU' },
  { name: 'Austria', dialingCode: '+43', isoCode: 'AT' },
  { name: 'Bangladesh', dialingCode: '+880', isoCode: 'BD' },
  { name: 'Belgium', dialingCode: '+32', isoCode: 'BE' },
  { name: 'Brazil', dialingCode: '+55', isoCode: 'BR' },
  { name: 'Bulgaria', dialingCode: '+359', isoCode: 'BG' },
  { name: 'Canada', dialingCode: '+1', isoCode: 'CA' },
  { name: 'Chile', dialingCode: '+56', isoCode: 'CL' },
  { name: 'China', dialingCode: '+86', isoCode: 'CN' },
  { name: 'Colombia', dialingCode: '+57', isoCode: 'CO' },
  { name: 'Croatia', dialingCode: '+385', isoCode: 'HR' },
  { name: 'Cyprus', dialingCode: '+357', isoCode: 'CY' },
  { name: 'Czech Republic', dialingCode: '+420', isoCode: 'CZ' },
  { name: 'Denmark', dialingCode: '+45', isoCode: 'DK' },
  { name: 'Egypt', dialingCode: '+20', isoCode: 'EG' },
  { name: 'Estonia', dialingCode: '+372', isoCode: 'EE' },
  { name: 'Finland', dialingCode: '+358', isoCode: 'FI' },
  { name: 'France', dialingCode: '+33', isoCode: 'FR' },
  { name: 'Germany', dialingCode: '+49', isoCode: 'DE' },
  { name: 'Ghana', dialingCode: '+233', isoCode: 'GH' },
  { name: 'Greece', dialingCode: '+30', isoCode: 'GR' },
  { name: 'Hong Kong', dialingCode: '+852', isoCode: 'HK' },
  { name: 'Hungary', dialingCode: '+36', isoCode: 'HU' },
  { name: 'Iceland', dialingCode: '+354', isoCode: 'IS' },
  { name: 'India', dialingCode: '+91', isoCode: 'IN' },
  { name: 'Indonesia', dialingCode: '+62', isoCode: 'ID' },
  { name: 'Ireland', dialingCode: '+353', isoCode: 'IE' },
  { name: 'Israel', dialingCode: '+972', isoCode: 'IL' },
  { name: 'Italy', dialingCode: '+39', isoCode: 'IT' },
  { name: 'Japan', dialingCode: '+81', isoCode: 'JP' },
  { name: 'Jordan', dialingCode: '+962', isoCode: 'JO' },
  { name: 'Kenya', dialingCode: '+254', isoCode: 'KE' },
  { name: 'Latvia', dialingCode: '+371', isoCode: 'LV' },
  { name: 'Lebanon', dialingCode: '+961', isoCode: 'LB' },
  { name: 'Lithuania', dialingCode: '+370', isoCode: 'LT' },
  { name: 'Luxembourg', dialingCode: '+352', isoCode: 'LU' },
  { name: 'Malaysia', dialingCode: '+60', isoCode: 'MY' },
  { name: 'Mexico', dialingCode: '+52', isoCode: 'MX' },
  { name: 'Morocco', dialingCode: '+212', isoCode: 'MA' },
  { name: 'Netherlands', dialingCode: '+31', isoCode: 'NL' },
  { name: 'New Zealand', dialingCode: '+64', isoCode: 'NZ' },
  { name: 'Nigeria', dialingCode: '+234', isoCode: 'NG' },
  { name: 'Norway', dialingCode: '+47', isoCode: 'NO' },
  { name: 'Pakistan', dialingCode: '+92', isoCode: 'PK' },
  { name: 'Peru', dialingCode: '+51', isoCode: 'PE' },
  { name: 'Philippines', dialingCode: '+63', isoCode: 'PH' },
  { name: 'Poland', dialingCode: '+48', isoCode: 'PL' },
  { name: 'Portugal', dialingCode: '+351', isoCode: 'PT' },
  { name: 'Qatar', dialingCode: '+974', isoCode: 'QA' },
  { name: 'Romania', dialingCode: '+40', isoCode: 'RO' },
  { name: 'Saudi Arabia', dialingCode: '+966', isoCode: 'SA' },
  { name: 'Singapore', dialingCode: '+65', isoCode: 'SG' },
  { name: 'Slovakia', dialingCode: '+421', isoCode: 'SK' },
  { name: 'Slovenia', dialingCode: '+386', isoCode: 'SI' },
  { name: 'South Africa', dialingCode: '+27', isoCode: 'ZA' },
  { name: 'South Korea', dialingCode: '+82', isoCode: 'KR' },
  { name: 'Spain', dialingCode: '+34', isoCode: 'ES' },
  { name: 'Sweden', dialingCode: '+46', isoCode: 'SE' },
  { name: 'Switzerland', dialingCode: '+41', isoCode: 'CH' },
  { name: 'Taiwan', dialingCode: '+886', isoCode: 'TW' },
  { name: 'Thailand', dialingCode: '+66', isoCode: 'TH' },
  { name: 'Turkey', dialingCode: '+90', isoCode: 'TR' },
  { name: 'Ukraine', dialingCode: '+380', isoCode: 'UA' },
  { name: 'United Arab Emirates', dialingCode: '+971', isoCode: 'AE' },
  { name: 'United Kingdom', dialingCode: '+44', isoCode: 'GB' },
  { name: 'United States', dialingCode: '+1', isoCode: 'US' },
  { name: 'Vietnam', dialingCode: '+84', isoCode: 'VN' },
]

export function getCountryFlag(isoCode: string) {
  return String.fromCodePoint(
    ...isoCode
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0)),
  )
}

export function getCountryDialingCode(countryName: string | null | undefined) {
  return COUNTRY_OPTIONS.find((country) => country.name === countryName)?.dialingCode ?? ''
}
