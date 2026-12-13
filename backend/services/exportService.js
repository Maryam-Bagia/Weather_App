// Turns saved records into downloadable files: JSON, CSV, XML, Markdown and PDF.
// Temperatures are stored in °C and rainfall in mm.
const PDFDocument = require('pdfkit');

// ---------- JSON ----------
function toJSON(records) {
  return JSON.stringify(records, null, 2);
}

// ---------- CSV (one row per day) ----------
// Wrap each value in quotes and double any quote inside, so commas never break the file
function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function toCSV(records) {
  const header = [
    'record_id', 'location', 'country', 'latitude', 'longitude',
    'start_date', 'end_date', 'note', 'date', 'temp_max_c', 'temp_min_c', 'rain_mm', 'weather',
  ];
  const lines = [header.join(',')];
  for (const r of records) {
    for (const d of r.days) {
      const row = [
        r.id, r.location_name, r.country, r.latitude, r.longitude,
        r.start_date, r.end_date, r.note, d.date, d.temp_max, d.temp_min, d.precipitation, d.description,
      ];
      lines.push(row.map(csvCell).join(','));
    }
  }
  return lines.join('\n');
}

// ---------- XML ----------
// Characters like & and < have special meaning in XML, so we replace them
function escapeXml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toXML(records) {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<weatherRecords>\n';
  for (const r of records) {
    xml += `  <record id="${r.id}">\n`;
    xml += `    <location>${escapeXml(r.location_name)}</location>\n`;
    xml += `    <country>${escapeXml(r.country)}</country>\n`;
    xml += `    <latitude>${r.latitude}</latitude>\n`;
    xml += `    <longitude>${r.longitude}</longitude>\n`;
    xml += `    <startDate>${r.start_date}</startDate>\n`;
    xml += `    <endDate>${r.end_date}</endDate>\n`;
    xml += `    <note>${escapeXml(r.note)}</note>\n`;
    xml += '    <days>\n';
    for (const d of r.days) {
      xml += `      <day date="${d.date}">\n`;
      xml += `        <tempMaxC>${d.temp_max ?? ''}</tempMaxC>\n`;
      xml += `        <tempMinC>${d.temp_min ?? ''}</tempMinC>\n`;
      xml += `        <rainMm>${d.precipitation ?? ''}</rainMm>\n`;
      xml += `        <weather>${escapeXml(d.description)}</weather>\n`;
      xml += '      </day>\n';
    }
    xml += '    </days>\n  </record>\n';
  }
  return xml + '</weatherRecords>\n';
}

// ---------- Markdown ----------
function toMarkdown(records) {
  let md = '# Saved Weather Records\n\n';
  for (const r of records) {
    md += `## #${r.id} ${r.location_name}${r.country ? ', ' + r.country : ''}\n\n`;
    md += `- Dates: ${r.start_date} to ${r.end_date}\n`;
    md += `- Coordinates: ${r.latitude}, ${r.longitude}\n`;
    if (r.note) md += `- Note: ${r.note}\n`;
    md += '\n| Date | Max °C | Min °C | Rain mm | Weather |\n| --- | --- | --- | --- | --- |\n';
    for (const d of r.days) {
      md += `| ${d.date} | ${d.temp_max ?? '-'} | ${d.temp_min ?? '-'} | ${d.precipitation ?? '-'} | ${d.description} |\n`;
    }
    md += '\n';
  }
  return md;
}

// ---------- PDF ----------
// PDFKit writes straight into the HTTP response ("pipe"), so we pass res in.
function writePDF(records, res) {
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);

  doc.fontSize(20).text('Saved Weather Records', { align: 'center' });
  doc.moveDown();

  for (const r of records) {
    doc.fontSize(14).text(`#${r.id}  ${r.location_name}${r.country ? ', ' + r.country : ''}`);
    doc.fontSize(10).text(`Dates: ${r.start_date} to ${r.end_date}   |   Coordinates: ${r.latitude}, ${r.longitude}`);
    if (r.note) doc.text(`Note: ${r.note}`);
    doc.moveDown(0.5);
    for (const d of r.days) {
      doc.text(
        `${d.date}   max ${d.temp_max ?? '-'}°C   min ${d.temp_min ?? '-'}°C   rain ${d.precipitation ?? '-'} mm   ${d.description}`
      );
    }
    doc.moveDown();
  }
  doc.end();
}

module.exports = { toJSON, toCSV, toXML, toMarkdown, writePDF };
