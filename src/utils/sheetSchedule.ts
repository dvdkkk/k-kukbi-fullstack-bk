const GOOGLE_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1qGjGea8cKHfza8-TKSY7KCivIjKYZiRngCgSWeMZ2OA/export?format=csv&gid=0';

/**
 * RFC-4180 compliant CSV parser that properly handles quoted fields
 * containing newlines and escaped double quotes.
 */
export function parseCsv(csvText: string): string[][] {
  const sanitized = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < sanitized.length; i++) {
    const char = sanitized[i];
    const nextChar = sanitized[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Fetches '시트1' (gid=0) CSV from Google Sheets and returns the value of cell D8.
 */
export async function fetchScheduleD8(signal?: AbortSignal): Promise<string | null> {
  const url = `${GOOGLE_SHEET_CSV_URL}&_ts=${Date.now()}`;
  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch Google Sheet CSV: ${response.status}`);
  }

  const csvText = await response.text();
  const rows = parseCsv(csvText);

  // D8 -> row index 7 (8th row), column index 3 (D column)
  const rawD8 = rows[7]?.[3];
  const trimmed = rawD8?.trim();

  return trimmed ? trimmed : null;
}
