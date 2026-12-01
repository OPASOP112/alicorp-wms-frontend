import {createCsv} from './export-csv';
describe('Exportación CSV',()=>{
 it('escapa delimitadores, comillas y saltos de línea',()=>{expect(createCsv(['Nombre'],[['A;"B"\nC']])).toBe('\uFEFF"Nombre"\r\n"A;""B""\nC"');});
 it('neutraliza fórmulas incluso después de espacios',()=>{const csv=createCsv(['Valor'],[['=1+1'],[' \t@SUM(1)'],['-CMD'],['+1']]);expect(csv).toContain('"\'=1+1"');expect(csv).toContain('"\' \t@SUM(1)"');expect(csv).toContain('"\'-CMD"');});
 it('conserva cero y diferencia vacío de valores numéricos',()=>{expect(createCsv(['A','B','C'],[[0,null,-2]])).toContain('"0";"";"-2"');});
});
