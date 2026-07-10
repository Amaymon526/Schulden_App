// Kleines, quote-sicheres CSV-Modul (kein externes Paket noetig).
// Unterstuetzt Felder mit Kommas, Anfuehrungszeichen und Zeilenumbruechen.

/**
 * Parst CSV-Text in ein Array von Zeilen (jede Zeile ein Array von Strings).
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }

    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ',') {
      row.push(field);
      field = '';
      i++;
      continue;
    }
    if (c === '\r') {
      i++;
      continue;
    }
    if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
      continue;
    }
    field += c;
    i++;
  }

  // Letztes Feld / letzte Zeile (falls Datei nicht mit Zeilenumbruch endet)
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function escapeField(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/**
 * Wandelt ein Array von Zeilen (Arrays) in CSV-Text um.
 */
export function stringifyCsv(rows) {
  return rows.map((r) => r.map(escapeField).join(',')).join('\n') + '\n';
}

/**
 * Liest CSV-Text als Array von Objekten anhand der ersten Zeile (Header).
 */
export function rowsToObjects(text) {
  const rows = parseCsv(text);
  if (rows.length === 0) return { headers: [], objects: [] };
  const headers = rows[0];
  const objects = rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] !== undefined ? r[idx] : '';
    });
    return obj;
  });
  return { headers, objects };
}

/**
 * Wandelt Objekte anhand einer Header-Reihenfolge in CSV-Text.
 */
export function objectsToCsv(headers, objects) {
  const rows = [headers];
  for (const obj of objects) {
    rows.push(headers.map((h) => obj[h]));
  }
  return stringifyCsv(rows);
}
