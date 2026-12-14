export const emptyMedicationData = (source = 'manual') => ({
  productName: '', manufacturer: '', lot: '', expiration: '', registration: '', serial: '', source, codeFormat: ''
});

export function normalize(value = '') {
  return String(value).normalize('NFKC').toUpperCase().replace(/^(LOTE|LOT|L)\s*[:#-]?/i, '').replace(/[\s._:/\\-]/g, '').trim();
}

export function parseStructuredCode(rawCode = '', format = '') {
  const raw = String(rawCode).trim();
  const data = emptyMedicationData('camera');
  data.codeFormat = format;
  data.serial = raw;
  // GS1: (01)GTIN(17)YYMMDD(10)LOTE(21)SERIAL
  const gtin = raw.match(/(?:\(01\)|01)(\d{14})/);
  const expiry = raw.match(/(?:\(17\)|17)(\d{6})/);
  const lot = raw.match(/(?:\(10\)|10)([A-Za-z0-9-]{2,20})/);
  const serial = raw.match(/(?:\(21\)|21)([A-Za-z0-9-]{2,30})/);
  if (gtin) data.registration = gtin[1];
  if (expiry) data.expiration = `${expiry[1].slice(4, 6)}/${expiry[1].slice(2, 4)}`;
  if (lot) data.lot = lot[1];
  if (serial) data.serial = serial[1];
  if (!data.lot && raw.length <= 40) data.lot = raw;
  return data;
}

export function parseOcrText(text = '', confidence = 0) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const joined = lines.join(' ');
  const data = emptyMedicationData('photo');
  data.productName = lines.find(line => /semaglut|tirzep|liraglut|ozemp|mounjaro|wegovy|glp.?1/i.test(line)) || '';
  data.lot = (joined.match(/(?:lote|lot|l)\s*[:#-]?\s*([A-Z0-9-]{3,30})/i) || [])[1] || '';
  data.expiration = (joined.match(/(?:val|validade|exp)\s*[:#-]?\s*(\d{2}[\/.]\d{2,4})/i) || [])[1] || '';
  data.registration = (joined.match(/(?:registro|reg)\s*[:#-]?\s*([A-Z0-9-]{4,30})/i) || [])[1] || '';
  data.serial = (joined.match(/(?:serial|s\/n)\s*[:#-]?\s*([A-Z0-9-]{4,30})/i) || [])[1] || '';
  data.ocrConfidence = confidence;
  return data;
}
