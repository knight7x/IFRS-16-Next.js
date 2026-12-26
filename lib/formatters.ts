export function formatAccounting(value: number | null | undefined, currencySymbol: string): string {
  if (value === null || value === undefined || isNaN(value)) return '—';
  const absVal = Math.abs(value);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value <= -0.005) {
    return currencySymbol + ' (' + formatted + ')';
  }
  return currencySymbol + ' ' + formatted;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return '—';
  const absVal = Math.abs(value);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value <= -0.005) return '(' + formatted + ')';
  return formatted;
}

export function formatDisplayDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '';
  let dateObj: Date;

  if (dateStr instanceof Date) {
    dateObj = dateStr;
  } else {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return (
    String(dateObj.getDate()).padStart(2, '0') +
    '-' +
    months[dateObj.getMonth()] +
    '-' +
    dateObj.getFullYear()
  );
}

export const CURRENCY_LIST = [
  'USD — United States Dollar',
  'EUR — Euro',
  'GBP — British Pound',
  'JPY — Japanese Yen',
  'CHF — Swiss Franc',
  'CAD — Canadian Dollar',
  'AUD — Australian Dollar',
  'AED — UAE Dirham',
  'AFN — Afghan Afghani',
  'ALL — Albanian Lek',
  'AMD — Armenian Dram',
  'ANG — Netherlands Antillean Guilder',
  'AOA — Angolan Kwanza',
  'ARS — Argentine Peso',
  'AWG — Aruban Florin',
  'AZN — Azerbaijani Manat',
  'BAM — Bosnia-Herzegovina Convertible Mark',
  'BBD — Barbadian Dollar',
  'BDT — Bangladeshi Taka',
  'BGN — Bulgarian Lev',
  'BHD — Bahraini Dinar',
  'BIF — Burundian Franc',
  'BMD — Bermudan Dollar',
  'BND — Brunei Dollar',
  'BOB — Bolivian Boliviano',
  'BRL — Brazilian Real',
  'BSD — Bahamian Dollar',
  'BTN — Bhutanese Ngultrum',
  'BWP — Botswanan Pula',
  'BYN — Belarusian Ruble',
  'BZD — Belize Dollar',
  'CDF — Congolese Franc',
  'CLP — Chilean Peso',
  'CNY — Chinese Yuan',
  'COP — Colombian Peso',
  'CRC — Costa Rican Colón',
  'CUP — Cuban Peso',
  'CVE — Cape Verdean Escudo',
  'CZK — Czech Koruna',
  'DJF — Djiboutian Franc',
  'DKK — Danish Krone',
  'DOP — Dominican Peso',
  'DZD — Algerian Dinar',
  'EGP — Egyptian Pound',
  'ERN — Eritrean Nakfa',
  'ETB — Ethiopian Birr',
  'FJD — Fijian Dollar',
  'FKP — Falkland Islands Pound',
  'GEL — Georgian Lari',
  'GHS — Ghanaian Cedi',
  'GIP — Gibraltar Pound',
  'GMD — Gambian Dalasi',
  'GNF — Guinean Franc',
  'GTQ — Guatemalan Quetzal',
  'GYD — Guyanaese Dollar',
  'HKD — Hong Kong Dollar',
  'HNL — Honduran Lempira',
  'HRK — Croatian Kuna',
  'HTG — Haitian Gourde',
  'HUF — Hungarian Forint',
  'IDR — Indonesian Rupiah',
  'ILS — Israeli New Shekel',
  'INR — Indian Rupee',
  'IQD — Iraqi Dinar',
  'IRR — Iranian Rial',
  'ISK — Icelandic Króna',
  'JMD — Jamaican Dollar',
  'JOD — Jordanian Dinar',
  'KES — Kenyan Shilling',
  'KGS — Kyrgystani Som',
  'KHR — Cambodian Riel',
  'KMF — Comorian Franc',
  'KPW — North Korean Won',
  'KRW — South Korean Won',
  'KWD — Kuwaiti Dinar',
  'KYD — Cayman Islands Dollar',
  'KZT — Kazakhstani Tenge',
  'LAK — Laotian Kip',
  'LBP — Lebanese Pound',
  'LKR — Sri Lankan Rupee',
  'LRD — Liberian Dollar',
  'LSL — Lesotho Loti',
  'LYD — Libyan Dinar',
  'MAD — Moroccan Dirham',
  'MDL — Moldovan Leu',
  'MGA — Malagasy Ariary',
  'MKD — Macedonian Denar',
  'MMK — Myanmar Kyat',
  'MNT — Mongolian Tugrik',
  'MOP — Macanese Pataca',
  'MRU — Mauritanian Ouguiya',
  'MUR — Mauritian Rupee',
  'MVR — Maldivian Rufiyaa',
  'MWK — Malawian Kwacha',
  'MXN — Mexican Peso',
  'MYR — Malaysian Ringgit',
  'MZN — Mozambican Metical',
  'NAD — Namibian Dollar',
  'NGN — Nigerian Naira',
  'NIO — Nicaraguan Córdoba',
  'NOK — Norwegian Krone',
  'NPR — Nepalese Rupee',
  'NZD — New Zealand Dollar',
  'OMR — Omani Rial',
  'PAB — Panamanian Balboa',
  'PEN — Peruvian Sol',
  'PGK — Papua New Guinean Kina',
  'PHP — Philippine Peso',
  'PKR — Pakistani Rupee',
  'PLN — Polish Zloty',
  'PYG — Paraguayan Guarani',
  'QAR — Qatari Rial',
  'RON — Romanian Leu',
  'RSD — Serbian Dinar',
  'RUB — Russian Ruble',
  'RWF — Rwandan Franc',
  'SAR — Saudi Riyal',
  'SBD — Solomon Islands Dollar',
  'SCR — Seychellois Rupee',
  'SDG — Sudanese Pound',
  'SEK — Swedish Krona',
  'SGD — Singapore Dollar',
  'SHP — St. Helena Pound',
  'SLL — Sierra Leonean Leone',
  'SOS — Somali Shilling',
  'SRD — Surinamese Dollar',
  'SSP — South Sudanese Pound',
  'STN — São Tomé & Príncipe Dobra',
  'SYP — Syrian Pound',
  'SZL — Swazi Lilangeni',
  'THB — Thai Baht',
  'TJS — Tajikistani Somoni',
  'TMT — Turkmenistani Manat',
  'TND — Tunisian Dinar',
  'TOP — Tongan Paʻanga',
  'TRY — Turkish Lira',
  'TTD — Trinidad & Tobago Dollar',
  'TWD — New Taiwan Dollar',
  'TZS — Tanzanian Shilling',
  'UAH — Ukrainian Hryvnia',
  'UGX — Ugandan Shilling',
  'UYU — Uruguayan Peso',
  'UZS — Uzbekistani Som',
  'VES — Venezuelan Bolívar',
  'VND — Vietnamese Dong',
  'VUV — Vanuatu Vatu',
  'WST — Samoan Tala',
  'XAF — Central African CFA Franc',
  'XCD — East Caribbean Dollar',
  'XOF — West African CFA Franc',
  'XPF — CFP Franc',
  'YER — Yemeni Rial',
  'ZAR — South African Rand',
  'ZMW — Zambian Kwacha',
  'ZWL — Zimbabwean Dollar',
];

export const getCurrencySymbol = (currency: string): string => {
  if (!currency) return '$';
  if (currency.startsWith('PKR')) return 'Rs';
  if (currency.startsWith('INR')) return '₹';
  if (currency.startsWith('USD')) return '$';
  if (currency.startsWith('EUR')) return '€';
  if (currency.startsWith('GBP')) return '£';
  if (currency.startsWith('JPY')) return '¥';
  if (currency.startsWith('CHF')) return 'Fr';
  if (currency.startsWith('CAD') || currency.startsWith('AUD') || currency.startsWith('SGD')) return '$';
  if (currency.startsWith('AED')) return 'د.إ';
  if (currency.startsWith('SAR')) return '﷼';
  if (currency.startsWith('ZAR')) return 'R';
  return currency.substring(0, 3);
};
