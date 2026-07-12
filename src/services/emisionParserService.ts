import * as XLSX from 'xlsx';
import { supabase } from '../config/supabase';

export interface IMSSEmision {
  id: string;
  tipo: 'EMA' | 'EBA';
  periodo_mes: number;
  periodo_bimestre: number | null;
  periodo_anio: number;
  registro_patronal: string;
  archivo_nombre: string;
  total_trabajadores: number;
  total_cuotas_imss: number;
  total_rcv: number;
  total_infonavit: number;
  total_general: number;
  status: 'uploaded' | 'parsed' | 'confronted';
  created_at: string;
  updated_at: string;
}

export interface IMSSEmisionDetalle {
  id: string;
  emision_id: string;
  nss: string;
  nombre_imss: string;
  curp: string;
  sdi_imss: number;
  dias_cotizados: number;
  cuota_fija: number;
  excedente_patron: number;
  excedente_obrero: number;
  pyd_patron: number;
  pyd_obrero: number;
  gym_patron: number;
  gym_obrero: number;
  rt_patron: number;
  guarderia: number;
  iv_patron: number;
  iv_obrero: number;
  retiro: number;
  ceav_patron: number;
  ceav_obrero: number;
  infonavit: number;
  total_linea: number;
  created_at: string;
}

type EmisionRecord = Omit<IMSSEmisionDetalle, 'id' | 'emision_id' | 'created_at'>;

const EMA_COLUMN_MAPPINGS: Array<[string[], keyof EmisionRecord]> = [
  [['nss', 'num seg social', 'numero de seguridad social', 'no seguridad social', 'no seg social', 'no de seguridad social', 'numero seguridad social', 'num seguro social', 'seguridad social'], 'nss'],
  [['nombre', 'nombre del asegurado', 'nombre asegurado', 'nombre del trabajador', 'trabajador', 'nombre trabajador'], 'nombre_imss'],
  [['sdi', 'salario diario integrado', 'sal diario int', 'salario diario', 'sd integrado', 'sbc', 'salario base cotizacion', 'salario base de cotizacion'], 'sdi_imss'],
  [['dias', 'dias cotizados', 'dias cot', 'dias cots'], 'dias_cotizados'],
  [['cuota fija', 'c fija', 'cf', 'cf pat', 'c fija pat', 'cuota fija pat', 'cuota fija patron', 'cuota fija patronal'], 'cuota_fija'],
  [['exc cf pat', 'exc pat', 'exc patron', 'excedente patron', 'excedente patronal', 'exc cf patron', 'exc c f pat', 'excedente cf patron'], 'excedente_patron'],
  [['exc cf obr', 'exc obr', 'exc obrero', 'excedente obrero', 'exc cf obrero', 'exc c f obr', 'excedente cf obrero'], 'excedente_obrero'],
  [['pd pat', 'prest din pat', 'prestaciones dinero patron', 'prestaciones dinero patronal', 'prest din patron', 'pd patron', 'p d pat'], 'pyd_patron'],
  [['pd obr', 'prest din obr', 'prestaciones dinero obrero', 'prest din obrero', 'pd obrero', 'p d obr'], 'pyd_obrero'],
  [['gtos med pens pat', 'gtos med pat', 'gm pat', 'gm patron', 'gastos medicos patron', 'gastos medicos patronal', 'gastos med pensionados pat', 'gtos medicos pat', 'g m p pat'], 'gym_patron'],
  [['gtos med pens obr', 'gtos med obr', 'gm obr', 'gm obrero', 'gastos medicos obrero', 'gastos med pensionados obr', 'gtos medicos obr', 'g m p obr'], 'gym_obrero'],
  [['riesgo trabajo', 'rt', 'riesgo trab', 'r t', 'riesgo de trabajo', 'rt pat', 'riesgo trabajo pat'], 'rt_patron'],
  [['iv pat', 'inv vida pat', 'invalidez vida patron', 'invalidez vida patronal', 'i y v pat', 'iyv pat', 'inv y vida pat', 'invalidez y vida pat', 'i v pat'], 'iv_patron'],
  [['iv obr', 'inv vida obr', 'invalidez vida obrero', 'i y v obr', 'iyv obr', 'inv y vida obr', 'invalidez y vida obr', 'i v obr'], 'iv_obrero'],
  [['guarderia', 'guarderias', 'guard y ps', 'guard', 'guarderia y ps', 'guarderias y prestaciones sociales', 'guard y prestaciones', 'gyps'], 'guarderia'],
];

const EBA_COLUMN_MAPPINGS: Array<[string[], keyof EmisionRecord]> = [
  [['nss', 'num seg social', 'numero de seguridad social', 'no seguridad social', 'no seg social', 'no de seguridad social', 'numero seguridad social'], 'nss'],
  [['nombre', 'nombre del asegurado', 'nombre asegurado', 'nombre del trabajador', 'trabajador', 'nombre trabajador'], 'nombre_imss'],
  [['sdi', 'salario diario integrado', 'sal diario int', 'salario diario', 'sd integrado', 'sbc', 'salario base cotizacion', 'salario base de cotizacion'], 'sdi_imss'],
  [['dias', 'dias cotizados', 'dias cot', 'dias cots'], 'dias_cotizados'],
  [['retiro', 'ret', 'rcv retiro', 'retiro sar', 'retiro pat', 'ret pat'], 'retiro'],
  [['cesantia vejez pat', 'ces vejez pat', 'cv pat', 'cv patron', 'cesantia y vejez patron', 'cesantia y vejez pat', 'cyv pat', 'c y v pat', 'ces y vej pat'], 'ceav_patron'],
  [['cesantia vejez obr', 'ces vejez obr', 'cv obr', 'cv obrero', 'cesantia y vejez obrero', 'cesantia y vejez obr', 'cyv obr', 'c y v obr', 'ces y vej obr'], 'ceav_obrero'],
  [['infonavit', 'inf', 'aport inf', 'aportacion infonavit', 'aport infonavit', 'infonavit pat', 'amort inf'], 'infonavit'],
];

const SKIP_ROW_KEYWORDS = ['total', 'subtotal', 'suma', 'gran total', 'totales'];

const EMA_POSITIONAL_ORDER: Array<keyof EmisionRecord> = [
  'nss', 'nombre_imss', 'sdi_imss', 'dias_cotizados',
  'cuota_fija', 'excedente_patron', 'excedente_obrero',
  'pyd_patron', 'pyd_obrero',
  'gym_patron', 'gym_obrero',
  'rt_patron', 'iv_patron', 'iv_obrero',
  'guarderia',
];

const EBA_POSITIONAL_ORDER: Array<keyof EmisionRecord> = [
  'nss', 'nombre_imss', 'sdi_imss', 'dias_cotizados',
  'retiro', 'ceav_patron', 'ceav_obrero',
  'infonavit',
];

class EmisionParserService {
  async getEmisiones(): Promise<IMSSEmision[]> {
    const { data, error } = await supabase
      .from('imss_emisiones')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Error al cargar emisiones: ${error.message}`);
    return data || [];
  }

  async getEmisionById(id: string): Promise<IMSSEmision | null> {
    const { data, error } = await supabase
      .from('imss_emisiones')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Error al cargar emision: ${error.message}`);
    return data;
  }

  async getEmisionDetalle(emisionId: string): Promise<IMSSEmisionDetalle[]> {
    const { data, error } = await supabase
      .from('imss_emision_detalle')
      .select('*')
      .eq('emision_id', emisionId)
      .order('nss');

    if (error) throw new Error(`Error al cargar detalle: ${error.message}`);
    return data || [];
  }

  async deleteEmision(id: string): Promise<void> {
    const { error: detError } = await supabase
      .from('imss_emision_detalle')
      .delete()
      .eq('emision_id', id);
    if (detError) throw new Error(`Error al eliminar detalle: ${detError.message}`);

    const { error } = await supabase
      .from('imss_emisiones')
      .delete()
      .eq('id', id);
    if (error) throw new Error(`Error al eliminar emision: ${error.message}`);
  }

  async uploadAndParse(
    content: string | ArrayBuffer,
    fileName: string,
    tipo: 'EMA' | 'EBA',
    periodoMes: number,
    periodoBimestre: number | null,
    periodoAnio: number,
    registroPatronal: string
  ): Promise<IMSSEmision> {
    const ext = '.' + fileName.split('.').pop()?.toLowerCase();
    let records: EmisionRecord[];

    if (ext === '.xls' || ext === '.xlsx') {
      if (typeof content === 'string') {
        throw new Error('El archivo Excel debe leerse como binario. Intente subir de nuevo.');
      }
      records = this.parseExcelFile(content, tipo);
    } else if (ext === '.pdf') {
      throw new Error(
        'El formato PDF no es soportado para procesamiento automatico. ' +
        'Descargue la emision en formato Excel desde el IDSE para poder procesarla.'
      );
    } else {
      if (typeof content !== 'string') {
        throw new Error('Formato de archivo no reconocido.');
      }
      records = this.parseTextFile(content, tipo);
    }

    if (records.length === 0) {
      throw new Error(
        'No se pudieron extraer registros del archivo. ' +
        'Verifique que sea un archivo de emision (EMA/EBA) descargado del IDSE en formato Excel.'
      );
    }

    // Convert content to string for archivo_raw storage
    let archivoRaw: string;
    if (typeof content === 'string') {
      archivoRaw = content;
    } else {
      const bytes = new Uint8Array(content);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      archivoRaw = btoa(binary);
    }

    const totalGeneral = records.reduce((sum, r) => sum + r.total_linea, 0);
    const totalCuotasImss = records.reduce((sum, r) => sum + r.cuota_fija + r.excedente_patron + r.excedente_obrero + r.pyd_patron + r.pyd_obrero + r.gym_patron + r.gym_obrero + r.rt_patron + r.iv_patron + r.iv_obrero + r.guarderia, 0);
    const totalRcv = records.reduce((sum, r) => sum + r.retiro + r.ceav_patron + r.ceav_obrero, 0);
    const totalInfonavit = records.reduce((sum, r) => sum + r.infonavit, 0);

    const { data: emision, error: emError } = await supabase
      .from('imss_emisiones')
      .insert([{
        tipo,
        periodo_mes: periodoMes,
        periodo_bimestre: periodoBimestre,
        periodo_anio: periodoAnio,
        registro_patronal: registroPatronal,
        archivo_raw: archivoRaw,
        archivo_nombre: fileName,
        total_trabajadores: records.length,
        total_cuotas_imss: parseFloat(totalCuotasImss.toFixed(2)),
        total_rcv: parseFloat(totalRcv.toFixed(2)),
        total_infonavit: parseFloat(totalInfonavit.toFixed(2)),
        total_general: parseFloat(totalGeneral.toFixed(2)),
        status: 'parsed',
      }])
      .select()
      .single();

    if (emError) throw new Error(`Error al guardar emision: ${emError.message}`);

    for (let i = 0; i < records.length; i += 100) {
      const batch = records.slice(i, i + 100).map(r => ({
        emision_id: emision.id,
        ...r,
      }));

      const { error: detError } = await supabase
        .from('imss_emision_detalle')
        .insert(batch);

      if (detError) throw new Error(`Error al guardar detalle (lote ${Math.floor(i / 100) + 1}): ${detError.message}`);
    }

    return emision;
  }

  parseExcelFile(data: ArrayBuffer, tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const workbook = XLSX.read(data, { type: 'array' });

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rawRows: unknown[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

      if (rawRows.length < 2) continue;

      const result = this.parseSheetRows(rawRows, tipo);
      if (result.length > 0) return result;
    }

    throw new Error(
      'No se encontraron registros de empleados en el archivo Excel. ' +
      'Verifique que sea una emision EMA o EBA descargada del IDSE.'
    );
  }

  private parseSheetRows(rawRows: unknown[][], tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const headerRowIdx = this.findHeaderRow(rawRows, tipo);

    if (headerRowIdx >= 0) {
      const headers = (rawRows[headerRowIdx] as unknown[]).map(c => String(c ?? ''));
      const columnMap = this.mapExcelColumns(headers, tipo);

      if (columnMap.nss !== undefined) {
        const dataRows = rawRows.slice(headerRowIdx + 1);
        return this.extractRecordsFromMappedRows(dataRows, headers, columnMap, tipo);
      }
    }

    // Fallback: scan for rows with NSS-like values and use positional mapping
    return this.extractRecordsPositional(rawRows, tipo);
  }

  private findHeaderRow(rawRows: unknown[][], tipo: 'EMA' | 'EBA'): number {
    const mappings = tipo === 'EMA' ? EMA_COLUMN_MAPPINGS : EBA_COLUMN_MAPPINGS;
    const maxScanRows = Math.min(rawRows.length, 20);

    for (let i = 0; i < maxScanRows; i++) {
      const row = rawRows[i];
      if (!Array.isArray(row) || row.length < 3) continue;

      const cellTexts = row.map(c => this.normalizeHeader(String(c ?? '')));
      let matchCount = 0;

      for (const [patterns] of mappings) {
        for (const cell of cellTexts) {
          if (!cell) continue;
          for (const pattern of patterns) {
            if (cell === pattern || cell.includes(pattern)) {
              matchCount++;
              break;
            }
          }
          if (matchCount >= 3) return i;
        }
      }

      // Also check for common header indicators
      const rowText = cellTexts.join(' ');
      if (
        (rowText.includes('nss') || rowText.includes('seg social') || rowText.includes('seguridad social')) &&
        (rowText.includes('nombre') || rowText.includes('trabajador') || rowText.includes('asegurado'))
      ) {
        return i;
      }
    }

    return -1;
  }

  private mapExcelColumns(
    headers: string[],
    tipo: 'EMA' | 'EBA'
  ): Record<string, number> {
    const mappings = tipo === 'EMA' ? EMA_COLUMN_MAPPINGS : EBA_COLUMN_MAPPINGS;
    const result: Record<string, number> = {};

    for (let colIdx = 0; colIdx < headers.length; colIdx++) {
      const normalized = this.normalizeHeader(headers[colIdx]);
      if (!normalized) continue;

      for (const [patterns, field] of mappings) {
        if (result[field] !== undefined) continue;

        for (const pattern of patterns) {
          if (normalized === pattern || normalized.includes(pattern)) {
            result[field] = colIdx;
            break;
          }
        }
      }
    }

    // Fallback: if NSS not found by name but first column has numeric-looking header
    if (result.nss === undefined && headers.length > 1) {
      const firstNorm = this.normalizeHeader(headers[0]);
      if (firstNorm.includes('no') || firstNorm.includes('num') || /^\d+$/.test(firstNorm)) {
        result.nss = 0;
      }
    }

    return result;
  }

  private extractRecordsFromMappedRows(
    dataRows: unknown[][],
    _headers: string[],
    columnMap: Record<string, number>,
    tipo: 'EMA' | 'EBA'
  ): EmisionRecord[] {
    const records: EmisionRecord[] = [];

    for (const row of dataRows) {
      if (!Array.isArray(row) || row.length < 3) continue;

      const nssIdx = columnMap.nss;
      if (nssIdx === undefined) continue;

      const nssRaw = String(row[nssIdx] ?? '');
      const nss = this.cleanNSS(nssRaw);
      if (!nss) continue;

      // Skip total/summary rows
      const firstCellText = String(row[0] ?? '').toLowerCase().trim();
      if (SKIP_ROW_KEYWORDS.some(kw => firstCellText.includes(kw))) continue;

      const getCellValue = (field: string) => {
        const idx = columnMap[field];
        return idx !== undefined ? row[idx] : undefined;
      };

      const record: EmisionRecord = {
        nss,
        nombre_imss: String(getCellValue('nombre_imss') ?? '').trim(),
        curp: '',
        sdi_imss: this.parseExcelNumber(getCellValue('sdi_imss')),
        dias_cotizados: Math.round(this.parseExcelNumber(getCellValue('dias_cotizados'))),
        cuota_fija: this.parseExcelNumber(getCellValue('cuota_fija')),
        excedente_patron: this.parseExcelNumber(getCellValue('excedente_patron')),
        excedente_obrero: this.parseExcelNumber(getCellValue('excedente_obrero')),
        pyd_patron: this.parseExcelNumber(getCellValue('pyd_patron')),
        pyd_obrero: this.parseExcelNumber(getCellValue('pyd_obrero')),
        gym_patron: this.parseExcelNumber(getCellValue('gym_patron')),
        gym_obrero: this.parseExcelNumber(getCellValue('gym_obrero')),
        rt_patron: this.parseExcelNumber(getCellValue('rt_patron')),
        iv_patron: this.parseExcelNumber(getCellValue('iv_patron')),
        iv_obrero: this.parseExcelNumber(getCellValue('iv_obrero')),
        guarderia: this.parseExcelNumber(getCellValue('guarderia')),
        retiro: this.parseExcelNumber(getCellValue('retiro')),
        ceav_patron: this.parseExcelNumber(getCellValue('ceav_patron')),
        ceav_obrero: this.parseExcelNumber(getCellValue('ceav_obrero')),
        infonavit: this.parseExcelNumber(getCellValue('infonavit')),
        total_linea: 0,
      };

      // For EMA, zero out EBA-specific fields if no mapping
      if (tipo === 'EMA' && columnMap.retiro === undefined) {
        record.retiro = 0;
        record.ceav_patron = 0;
        record.ceav_obrero = 0;
        record.infonavit = 0;
      }
      // For EBA, zero out EMA-specific fields if no mapping
      if (tipo === 'EBA' && columnMap.cuota_fija === undefined) {
        record.cuota_fija = 0;
        record.excedente_patron = 0;
        record.excedente_obrero = 0;
        record.pyd_patron = 0;
        record.pyd_obrero = 0;
        record.gym_patron = 0;
        record.gym_obrero = 0;
        record.rt_patron = 0;
        record.iv_patron = 0;
        record.iv_obrero = 0;
        record.guarderia = 0;
      }

      record.total_linea = this.sumTotal(record);
      records.push(record);
    }

    return records;
  }

  private extractRecordsPositional(rawRows: unknown[][], tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const records: EmisionRecord[] = [];
    const positionalOrder = tipo === 'EMA' ? EMA_POSITIONAL_ORDER : EBA_POSITIONAL_ORDER;

    for (const row of rawRows) {
      if (!Array.isArray(row) || row.length < 4) continue;

      const nssRaw = String(row[0] ?? '');
      const nss = this.cleanNSS(nssRaw);
      if (!nss) continue;

      // Skip total rows
      const rowLower = String(row[0] ?? '').toLowerCase();
      if (SKIP_ROW_KEYWORDS.some(kw => rowLower.includes(kw))) continue;

      const record: EmisionRecord = {
        nss,
        nombre_imss: String(row[1] ?? '').trim(),
        curp: '',
        sdi_imss: this.parseExcelNumber(row[2]),
        dias_cotizados: Math.round(this.parseExcelNumber(row[3])),
        cuota_fija: 0,
        excedente_patron: 0,
        excedente_obrero: 0,
        pyd_patron: 0,
        pyd_obrero: 0,
        gym_patron: 0,
        gym_obrero: 0,
        rt_patron: 0,
        iv_patron: 0,
        iv_obrero: 0,
        guarderia: 0,
        retiro: 0,
        ceav_patron: 0,
        ceav_obrero: 0,
        infonavit: 0,
        total_linea: 0,
      };

      // Fill positional values starting from column 4
      for (let i = 4; i < row.length && i < positionalOrder.length; i++) {
        const field = positionalOrder[i];
        if (field && field !== 'nss' && field !== 'nombre_imss' && field !== 'sdi_imss' && field !== 'dias_cotizados') {
          (record as Record<string, unknown>)[field] = this.parseExcelNumber(row[i]);
        }
      }

      record.total_linea = this.sumTotal(record);
      records.push(record);
    }

    return records;
  }

  private cleanNSS(raw: string): string | null {
    // Remove spaces, dashes, dots, and any non-digit characters
    const cleaned = raw.replace(/[\s\-./]/g, '');

    // Must be 10 or 11 digits
    if (!/^\d{10,11}$/.test(cleaned)) return null;

    // Reject strings that are clearly not NSS (all zeros, etc.)
    if (/^0+$/.test(cleaned)) return null;

    return cleaned;
  }

  private normalizeHeader(header: string): string {
    return header
      .toLowerCase()
      .trim()
      .replace(/[.,:;()\[\]{}]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/á/g, 'a')
      .replace(/é/g, 'e')
      .replace(/í/g, 'i')
      .replace(/ó/g, 'o')
      .replace(/ú/g, 'u')
      .replace(/ñ/g, 'n')
      .trim();
  }

  private parseExcelNumber(value: unknown): number {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return parseFloat(value.toFixed(2));
    const cleaned = String(value).replace(/[$,\s]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : parseFloat(num.toFixed(2));
  }

  parseTextFile(content: string, tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const lines = content.split('\n').filter(l => l.trim().length > 0);
    if (lines.length === 0) return [];

    if (lines[0].includes('|')) {
      return this.parsePipeDelimited(lines, tipo);
    } else if (lines[0].includes(',')) {
      return this.parseCSV(lines, tipo);
    } else {
      return this.parseFixedWidth(lines, tipo);
    }
  }

  private parsePipeDelimited(lines: string[], tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const records: EmisionRecord[] = [];
    const dataLines = lines.filter(l => !l.startsWith('H') && !l.startsWith('T') && l.split('|').length >= 5);

    for (const line of dataLines) {
      const fields = line.split('|').map(f => f.trim());
      if (fields.length < 5) continue;

      const nss = this.cleanNSS(fields[0] || '');
      if (!nss) continue;

      const record = this.buildRecordFromFields([nss, ...fields.slice(1)], tipo);
      if (record) records.push(record);
    }

    return records;
  }

  private parseCSV(lines: string[], tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const records: EmisionRecord[] = [];
    const startIdx = lines[0].toLowerCase().includes('nss') ? 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const fields = lines[i].split(',').map(f => f.trim().replace(/"/g, ''));
      if (fields.length < 5) continue;

      const nss = this.cleanNSS(fields[0] || '');
      if (!nss) continue;

      const record = this.buildRecordFromFields([nss, ...fields.slice(1)], tipo);
      if (record) records.push(record);
    }

    return records;
  }

  private parseFixedWidth(lines: string[], tipo: 'EMA' | 'EBA'): EmisionRecord[] {
    const records: EmisionRecord[] = [];

    for (const line of lines) {
      if (line.length < 50) continue;

      const nss = this.cleanNSS(line.substring(0, 11));
      if (!nss) continue;

      const nombre = line.substring(11, 61).trim();
      const sdi = this.parseFixedAmount(line.substring(61, 70));
      const dias = parseInt(line.substring(70, 73).trim()) || 0;

      let record: EmisionRecord;

      if (tipo === 'EMA') {
        record = {
          nss,
          nombre_imss: nombre,
          curp: '',
          sdi_imss: sdi,
          dias_cotizados: dias,
          cuota_fija: this.parseFixedAmount(line.substring(73, 82)),
          excedente_patron: this.parseFixedAmount(line.substring(82, 91)),
          excedente_obrero: this.parseFixedAmount(line.substring(91, 100)),
          pyd_patron: this.parseFixedAmount(line.substring(100, 109)),
          pyd_obrero: this.parseFixedAmount(line.substring(109, 118)),
          gym_patron: this.parseFixedAmount(line.substring(118, 127)),
          gym_obrero: this.parseFixedAmount(line.substring(127, 136)),
          rt_patron: this.parseFixedAmount(line.substring(136, 145)),
          iv_patron: this.parseFixedAmount(line.substring(145, 154)),
          iv_obrero: this.parseFixedAmount(line.substring(154, 163)),
          guarderia: this.parseFixedAmount(line.substring(163, 172)),
          retiro: 0,
          ceav_patron: 0,
          ceav_obrero: 0,
          infonavit: 0,
          total_linea: 0,
        };
      } else {
        record = {
          nss,
          nombre_imss: nombre,
          curp: '',
          sdi_imss: sdi,
          dias_cotizados: dias,
          cuota_fija: 0,
          excedente_patron: 0,
          excedente_obrero: 0,
          pyd_patron: 0,
          pyd_obrero: 0,
          gym_patron: 0,
          gym_obrero: 0,
          rt_patron: 0,
          iv_patron: 0,
          iv_obrero: 0,
          guarderia: 0,
          retiro: this.parseFixedAmount(line.substring(73, 82)),
          ceav_patron: this.parseFixedAmount(line.substring(82, 91)),
          ceav_obrero: this.parseFixedAmount(line.substring(91, 100)),
          infonavit: this.parseFixedAmount(line.substring(100, 109)),
          total_linea: 0,
        };
      }

      record.total_linea = this.sumTotal(record);
      records.push(record);
    }

    return records;
  }

  private buildRecordFromFields(fields: string[], tipo: 'EMA' | 'EBA'): EmisionRecord | null {
    const nss = fields[0] || '';
    const nombre = fields[1] || '';
    const sdi = parseFloat(fields[2]) || 0;
    const dias = parseInt(fields[3]) || 0;

    let record: EmisionRecord;

    if (tipo === 'EMA') {
      record = {
        nss,
        nombre_imss: nombre,
        curp: '',
        sdi_imss: sdi,
        dias_cotizados: dias,
        cuota_fija: parseFloat(fields[4]) || 0,
        excedente_patron: parseFloat(fields[5]) || 0,
        excedente_obrero: parseFloat(fields[6]) || 0,
        pyd_patron: parseFloat(fields[7]) || 0,
        pyd_obrero: parseFloat(fields[8]) || 0,
        gym_patron: parseFloat(fields[9]) || 0,
        gym_obrero: parseFloat(fields[10]) || 0,
        rt_patron: parseFloat(fields[11]) || 0,
        iv_patron: parseFloat(fields[12]) || 0,
        iv_obrero: parseFloat(fields[13]) || 0,
        guarderia: parseFloat(fields[14]) || 0,
        retiro: 0,
        ceav_patron: 0,
        ceav_obrero: 0,
        infonavit: 0,
        total_linea: 0,
      };
    } else {
      record = {
        nss,
        nombre_imss: nombre,
        curp: '',
        sdi_imss: sdi,
        dias_cotizados: dias,
        cuota_fija: 0,
        excedente_patron: 0,
        excedente_obrero: 0,
        pyd_patron: 0,
        pyd_obrero: 0,
        gym_patron: 0,
        gym_obrero: 0,
        rt_patron: 0,
        iv_patron: 0,
        iv_obrero: 0,
        guarderia: 0,
        retiro: parseFloat(fields[4]) || 0,
        ceav_patron: parseFloat(fields[5]) || 0,
        ceav_obrero: parseFloat(fields[6]) || 0,
        infonavit: parseFloat(fields[7]) || 0,
        total_linea: 0,
      };
    }

    record.total_linea = this.sumTotal(record);
    return record;
  }

  private parseFixedAmount(str: string): number {
    const cleaned = str.trim();
    if (!cleaned) return 0;
    const val = parseInt(cleaned);
    if (isNaN(val)) return 0;
    return val / 100;
  }

  private sumTotal(r: EmisionRecord): number {
    return parseFloat((
      r.cuota_fija + r.excedente_patron + r.excedente_obrero +
      r.pyd_patron + r.pyd_obrero +
      r.gym_patron + r.gym_obrero +
      r.rt_patron + r.iv_patron + r.iv_obrero +
      r.guarderia + r.retiro + r.ceav_patron + r.ceav_obrero + r.infonavit
    ).toFixed(2));
  }
}

export const emisionParserService = new EmisionParserService();
