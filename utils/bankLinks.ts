export const BANK_PAYMENT_URLS: Record<string, string> = {
  // --- ARGENTINA ---
  "Galicia": "https://onlinebanking.bancogalicia.com.ar/",
  "BBVA": "https://www.bbva.com.ar/personas/servicios-digitales/banca-online.html",
  "Santander": "https://www.santander.com.ar/banca-online-personas",
  "Macro": "https://www.macro.com.ar/bancainternet/",
  "HSBC": "https://www.hsbc.com.ar/hsbconline/",
  "ICBC": "https://www.accessbanking.com.ar/",
  "Supervielle": "https://www.supervielle.com.ar/personas/banca-virtual",
  "Patagonia": "https://ebankpersonas.bancopatagonia.com.ar/",
  "Credicoop": "https://www.bancocredicoop.coop/personas/banca-internet",
  "Hipotecario": "https://www.hipotecario.com.ar/personas/home-banking/",
  "Nación": "https://www.bna.com.ar/Personas/HomeBanking",
  "BNA": "https://www.bna.com.ar/Personas/HomeBanking",
  "Banco Ciudad": "https://www.bancociudad.com.ar/home-banking/",
  "Banco Provincia": "https://www.bancoprovincia.com.ar/bip/ingreso",
  "Naranja X": "https://www.naranjax.com/tarjetas-de-credito/como-pagar-tu-resumen-de-cuenta",
  "Mercado Pago": "https://www.mercadopago.com.ar/ms/pagar-servicios",
  "Brubank": "https://www.brubank.com/",
  "Ualá": "https://www.uala.com.ar/",
  "Cencosud": "https://www.tarjetacencosud.com.ar/pagar-resumen",
  "American Express": "https://www.americanexpress.com/en-us/account/login",

  // --- UNITED STATES ---
  "Chase": "https://www.chase.com/digital/login",
  "Bank of America": "https://www.bankofamerica.com/credit-cards/",
  "Citi": "https://online.citi.com/US/login.do",
  "Citibank": "https://online.citi.com/US/login.do",
  "Capital One": "https://www.capitalone.com/",
  "Wells Fargo": "https://www.wellsfargo.com/credit-cards/",
  "Discover": "https://portal.discover.com/customer/en/login",
  "US Bank": "https://onlinebanking.usbank.com/",

  // --- UNITED KINGDOM ---
  "Barclays": "https://www.barclays.co.uk/ways-to-bank/online-banking/",
  "Lloyds": "https://www.lloydsbankinggroup.com/",
  "NatWest": "https://www.natwest.com/",
  "Halifax": "https://www.halifax.co.uk/",
  "HSBC UK": "https://www.hsbc.co.uk/",
  "Monzo": "https://monzo.com/",
  "Starling": "https://www.starlingbank.com/",

  // --- EUROPE ---
  "ING": "https://www.ing.com/",
  "BNP Paribas": "https://mabanque.bnpparibas/",
  "Deutsche Bank": "https://www.deutsche-bank.de/",
  "Santander ES": "https://www.bancosantander.es/",
  "CaixaBank": "https://www.caixabank.es/",
  "Revolut": "https://www.revolut.com/",
  "N26": "https://app.n26.com/",

  // --- BRAZIL ---
  "Nubank": "https://app.nubank.com.br/",
  "Itaú": "https://www.itau.com.br/",
  "Bradesco": "https://www.bradesco.com.br/",
  "Banco do Brasil": "https://www.bb.com.br/",
  "Santander BR": "https://www.santander.com.br/",
  "Inter": "https://inter.co/",
  "C6 Bank": "https://www.c6bank.com.br/",

  // --- MEXICO ---
  "BBVA MX": "https://www.bbva.mx/",
  "Santander MX": "https://www.santander.com.mx/",
  "Banamex": "https://www.banamex.com/",
  "Banorte": "https://www.banorte.com/",
  "HSBC MX": "https://www.hsbc.com.mx/",
  "Nu": "https://nu.com.mx/",

  // --- COLOMBIA ---
  "Bancolombia": "https://www.bancolombia.com/",
  "Davivienda": "https://www.davivienda.com/",
  "Banco de Bogotá": "https://www.bancodebogota.com/",

  // --- CHILE ---
  "BancoEstado": "https://www.bancoestado.cl/",
  "Banco de Chile": "https://www.bancochile.cl/",
  "Scotiabank CL": "https://www.scotiabank.cl/",
  "Falabella": "https://www.falabella.com/falabella-cl/",

  // --- GLOBAL FINTECHS ---
  "Wise": "https://wise.com/",
  "PayPal": "https://www.paypal.com/",
  "Stripe": "https://dashboard.stripe.com/",
};

/**
 * Returns the online banking URL for a given bank name.
 * Falls back to a smart web search if the bank is not in the map.
 */
export const getPaymentLink = (bankName: string): string => {
  const cleanName = bankName.trim();
  const directLink = BANK_PAYMENT_URLS[cleanName];

  if (directLink) return directLink;

  // Generic fallback — no country assumption
  const searchQuery = `${cleanName} credit card online payment`;
  return `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
};
