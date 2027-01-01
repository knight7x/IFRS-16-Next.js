import * as XLSX from 'xlsx';
import { date, design, factor, integer, money, rate, type Sheet } from './sheet';

// SheetJS CE retains the formula cache and hyperlinks, but does not write custom
// fonts, frozen rows or page setup. Apply those features to our own export only.
// No imported file, user text or formula is parsed as markup by this layer.
type Part = { content: Uint8Array; size: number };
const formats = [money, rate, factor, integer, date];
const palette = ['102C32', 'FFFFFF', '143850', '154FAB', '006341', '006B59'];
const fills = ['10363E', 'D9EFEB', 'F2F7F8', 'EAF2FF', '006B59'];
function theme() {
  const styles = new Map<string, number>();
  function index(font = 0, fill = 0, num = 0) {
    const key = [font, fill, num].join(' ');
    if (!styles.has(key)) styles.set(key, styles.size);
    return styles.get(key)!;
  }
  index();
  function xml() {
    const nums = formats.map((v, i) => `<numFmt numFmtId="${164 + i}" formatCode="${v}"/>`);
    const fonts = [...palette, 'FFFFFF', '006B59'].map(
      (color, i) =>
        `<font>${[1, 2, 6].includes(i) ? '<b/>' : ''}${i === 7 ? '<u/>' : ''}<sz val="${i === 6 ? 14 : 10}"/><color rgb="FF${color}"/><name val="Calibri"/><family val="2"/></font>`,
    );
    const backgrounds = [
      '<fill><patternFill patternType="none"/></fill>',
      '<fill><patternFill patternType="gray125"/></fill>',
      ...fills.map(
        (c) =>
          `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`,
      ),
    ];
    const xf = Array.from(styles.keys()).map((k) => {
      const [font, fill, num] = k.split(' ');
      return `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1" horizontal="${num === '0' ? 'left' : 'right'}" indent="1"/></xf>`;
    });
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      `<numFmts count="${nums.length}">${nums.join('')}</numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts>` +
      `<fills count="${backgrounds.length}">${backgrounds.join('')}</fills>` +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      `<cellXfs count="${xf.length}">${xf.join('')}</cellXfs>` +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="1"><dxf><font><b/><color rgb="FF942E17"/></font><fill><patternFill><bgColor rgb="FFFFE4DC"/></patternFill></fill></dxf></dxfs></styleSheet>'
    );
  }
  return { index, xml };
}
function styleSheet(sheet: Sheet, xml: string, index: ReturnType<typeof theme>['index']) {
  const d = design(sheet),
    freeze = d.freeze;
  const pane = freeze
    ? `<pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/>`
    : '';
  const rows = new Map<number, number>();
  const widths = sheet['!cols']!.map((c) => c.wch ?? 20);
  const wide = new Map<string, number>();
  for (const range of sheet['!merges'] ?? [])
    wide.set(
      XLSX.utils.encode_cell(range.s),
      widths.slice(range.s.c, range.e.c + 1).reduce((a, b) => a + b, 0),
    );
  const last = XLSX.utils.decode_range(sheet['!ref']!).e.r + 1;
  const color = d.title ? '006B59' : d.status ? '95510A' : d.input.size ? '245CA1' : '237A76';
  const setup = `<sheetPr><tabColor rgb="FF${color}"/><pageSetUpPr fitToPage="1"/></sheetPr>`;
  const view = `<sheetViews><sheetView showGridLines="0" workbookViewId="0">${pane}</sheetView></sheetViews>`;
  let page = xml.replace(/<sheetViews>.*?<\/sheetViews>/, view).replace(/<dimension /, setup + '<dimension ');
  page = page.replace(/<c r="([A-Z]+[0-9]+)"([^>]*)>/g, (_, a: string, attrs: string) => {
    const { r, c } = XLSX.utils.decode_cell(a);
    const n = r + 1,
      cell = sheet[a];
    const num = formats.indexOf(cell.z === '0' ? integer : cell.z);
    const strong = n === d.header,
      band = d.bands.includes(n);
    let font = cell.l ? 7 : d.input.has(a) ? 3 : cell.f?.includes('!') ? 4 : 0;
    let fill = d.input.has(a) ? 5 : n % 2 === 0 ? 4 : 0;
    if (n === d.title) {
      font = 6;
      fill = 2;
    } else if (strong) {
      font = 1;
      fill = 2;
    } else if (band) {
      font = 2;
      fill = 3;
    } else if (d.title && sheet['B' + n]?.v === 'Checks to review') {
      font = cell.l ? 7 : 2;
      fill = 3;
    }
    const space = Math.max(5, Math.floor(((wide.get(a) ?? widths[c] ?? 18) - 3) * 0.9));
    let lines = 1;
    if (typeof cell.v === 'string') {
      lines = 0;
      for (const line of cell.v.split('\n')) {
        let used = 0;
        lines++;
        for (const word of line.split(' ')) {
          if (used && used + word.length > space) {
            lines++;
            used = 0;
          }
          used += word.length + 1;
          if (used > space + 1) {
            lines += Math.floor((used - 1) / space);
            used %= space;
          }
        }
      }
    }
    const min = d.title === n ? 35 : strong ? 30 : band ? 24 : d.title ? 23 : 19;
    rows.set(n, Math.min(405, Math.max(rows.get(n) ?? 0, lines * 15 + 5, min)));
    const id = index(font, fill, num < 0 ? 0 : num + 164);
    return `<c r="${a}" s="${id}"${attrs.replace(/ s="\d+"/, '')}>`;
  });
  page = page.replace(
    /<row r="(\d+)"/g,
    (_, n: string) => `<row r="${n}" ht="${rows.get(+n) ?? 16}" customHeight="1"`,
  );
  const status = d.status;
  if (status && last > 1) {
    const conditional = `<conditionalFormatting sqref="${status}2:${status}${last}"><cfRule type="cellIs" dxfId="0" priority="1" operator="equal"><formula>"Review"</formula></cfRule></conditionalFormatting>`;
    page = page.replace(/(?=<(?:hyperlinks|ignoredErrors|\/worksheet)\b)/, conditional);
  }
  const print = `<printOptions horizontalCentered="1"/><pageMargins left="0.32" right="0.32" top="0.48" bottom="0.55" header="0.22" footer="0.24"/><pageSetup paperSize="9" orientation="${widths.length > 5 ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;LLeaseAccounting.software&amp;C&amp;A&amp;R&amp;P / &amp;N</oddFooter></headerFooter>`;
  return page.replace(/(?=<(?:ignoredErrors|\/worksheet)\b)/, print);
}

export function bytes(book: XLSX.WorkBook) {
  const raw = new Uint8Array(XLSX.write(book, { type: 'array', bookType: 'xlsx', ignoreEC: false }));
  const zip = XLSX.CFB.read(raw, { type: 'array' });
  const decoder = new TextDecoder(),
    encoder = new TextEncoder();
  function update(part: string, format: (s: string) => string) {
    const file: Part = XLSX.CFB.find(zip, part);
    file.content = encoder.encode(format(decoder.decode(file.content)));
    file.size = file.content.length;
  }
  const t = theme();
  book.SheetNames.forEach((name, i) =>
    update('sheet' + (i + 1) + '.xml', (s) => styleSheet(book.Sheets[name], s, t.index)),
  );
  update('styles.xml', t.xml);
  update('workbook.xml', (s) =>
    s.replace(
      '</workbook>',
      '<calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1" iterate="0"/></workbook>',
    ),
  );
  return new Uint8Array(XLSX.CFB.write(zip, { type: 'array', fileType: 'zip', compression: true }));
}

export function save(book: XLSX.WorkBook, name: string) {
  const link = document.createElement('a');
  const blob = new Blob([bytes(book)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
