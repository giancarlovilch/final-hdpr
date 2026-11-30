# -*- coding: utf-8 -*-
"""Informe del proyecto final: informe_pf.md + capturas -> DOCX (formato de la TA4) -> PDF con Word."""
import copy, io, os, re, shutil, subprocess, sys
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

DOCS = os.path.dirname(os.path.abspath(__file__))
CAP = os.path.join(DOCS, 'capturas')
DIA = os.path.join(DOCS, 'diagramas')
# Uso: py construir_informe.py [informe|propuesta]
TIPO = sys.argv[1] if len(sys.argv) > 1 else 'informe'
MD = os.path.join(DOCS, 'informe_pf.md' if TIPO == 'informe' else 'propuesta_pf.md')
OUT = os.path.join(DOCS, 'salida', 'Informe_Tecnico_PF_Grupo6.docx' if TIPO == 'informe' else 'Propuesta_Inicial_Grupo6.docx')
PORTADA = '"PROYECTO FINAL"' if TIPO == 'informe' else '"PROPUESTA DE PROYECTO INICIAL"'
SALTOS = r'(1|3|4|5|6|8|9)\. ' if TIPO == 'informe' else r'(1|5)\. '
os.makedirs(os.path.dirname(OUT), exist_ok=True)
FONT = 'Times New Roman'

body = io.open(MD, encoding='utf-8').read()
faltan, n = [], [0]


def captura(m):
    archivo, texto = m.group(1).strip(), m.group(2).strip()
    ruta = os.path.join(CAP, archivo)
    if not os.path.exists(ruta):
        faltan.append(archivo)
        return ''
    n[0] += 1
    return '![](%s)\n\n*Captura %d. %s*' % (ruta.replace(os.sep, '/'), n[0], texto)


body = re.sub(r'\[\[captura: (.*?) \| (.*?)\]\]\n*', lambda m: captura(m) + '\n\n', body)
body = body.replace('Figura 1. Arquitectura de orientate.pe: componentes y flujo de datos',
                    '![](%s)\n\n*Figura 1. Arquitectura de orientate.pe: componentes y flujo de datos*' % os.path.join(DIA, 'arquitectura.png').replace(os.sep, '/'))
tmp = os.path.join(DOCS, 'salida', '_cuerpo.md')
io.open(tmp, 'w', encoding='utf-8').write(body)
subprocess.check_call(['pandoc', tmp, '-f', 'markdown-implicit_figures+pipe_tables', '-t', 'docx', '-o', OUT])
os.remove(tmp)

d = Document(OUT)
sec = d.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
sec.left_margin = sec.right_margin = sec.top_margin = sec.bottom_margin = Inches(1)
MAXW, MAXH = Inches(6.5), Inches(6.3)


def set_font(style, size=None, bold=None, italic=None):
    style.font.name = FONT
    rpr = style.element.get_or_add_rPr()
    rf = rpr.find(qn('w:rFonts'))
    if rf is None:
        rf = OxmlElement('w:rFonts')
        rpr.append(rf)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'):
        rf.set(qn(a), FONT)
    for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:cstheme', 'w:eastAsiaTheme'):
        if rf.get(qn(a)) is not None:
            del rf.attrib[qn(a)]
    style.font.color.rgb = RGBColor(0, 0, 0)
    if size:
        style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if italic is not None:
        style.font.italic = italic


for st in d.styles:
    if st.type == 1 and st.name not in ('Source Code',):
        try:
            set_font(st)
        except Exception:
            pass
set_font(d.styles['Normal'], 11)
for name, size, before, after in (('Heading 2', 15, 16, 6), ('Heading 3', 12.5, 10, 4)):
    st = d.styles[name]
    set_font(st, size, True, False)
    st.paragraph_format.space_before, st.paragraph_format.space_after = Pt(before), Pt(after)
    st.paragraph_format.keep_with_next = True
for name in ('Body Text', 'First Paragraph', 'Compact'):
    if name in [s.name for s in d.styles]:
        set_font(d.styles[name], 11)
        d.styles[name].paragraph_format.space_before = Pt(3)
        d.styles[name].paragraph_format.space_after = Pt(6)
for st in d.styles:
    if st.type == 2 and st.name in ('Hyperlink', 'Verbatim Char'):
        st.font.color.rgb = RGBColor(0x1F, 0x3A, 0x8A) if st.name == 'Hyperlink' else RGBColor(0, 0, 0)
        if st.name == 'Verbatim Char':
            st.font.name = 'Courier New'
            st.font.size = Pt(9.5)

paras = d.paragraphs
for i, p in enumerate(paras):
    if p.runs and p._p.findall('.//' + qn('w:drawing')):
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.space_before = Pt(8)
        for sh in p.runs:
            for inl in sh._r.findall('.//' + qn('wp:extent')):
                cx, cy = int(inl.get('cx')), int(inl.get('cy'))
                k = min(float(MAXW) / cx, float(MAXH) / cy)
                nx, ny = int(cx * k), int(cy * k)
                inl.set('cx', str(nx))
                inl.set('cy', str(ny))
                for ext in sh._r.findall('.//' + qn('a:ext')):
                    if ext.get('cx'):
                        ext.set('cx', str(nx))
                        ext.set('cy', str(ny))
    elif re.match(r'(Captura|Figura) \d+\.', p.text):
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(12)
        for r in p.runs:
            r.font.size = Pt(10)
            r.font.italic = True
    elif p.style.name == 'Source Code':
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for r in p.runs:
            r.font.name = 'Courier New'
            r.font.size = Pt(8.5)
            r.font.color.rgb = RGBColor(0, 0, 0)
            for c in r._r.findall(qn('w:rPr')):
                for tag in c.findall(qn('w:rStyle')):
                    c.remove(tag)
    elif p.style.name in ('Body Text', 'First Paragraph'):
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

for t in d.tables:
    t.style = d.styles['Table Grid'] if 'Table Grid' in [s.name for s in d.styles] else t.style
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    tblPr = t._tbl.tblPr
    bd = OxmlElement('w:tblBorders')
    for e in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        x = OxmlElement('w:' + e)
        x.set(qn('w:val'), 'single'); x.set(qn('w:sz'), '4'); x.set(qn('w:space'), '0'); x.set(qn('w:color'), '000000')
        bd.append(x)
    tblPr.append(bd)
    for ri, row in enumerate(t.rows):
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement('w:cantSplit'))
        if ri == 0:
            trPr.append(OxmlElement('w:tblHeader'))
        for c in row.cells:
            for p in c.paragraphs:
                p.paragraph_format.space_before = Pt(1)
                p.paragraph_format.space_after = Pt(1)
                p.paragraph_format.keep_with_next = ri == 0
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                for r in p.runs:
                    r.font.size = Pt(9.5)
                    r.font.bold = True if ri == 0 else r.font.bold

WIDTHS = {'Resultado real': [1.45, 1.6, 3.45], 'Indicador y meta': [3.4, 3.1]}
for t in d.tables:
    n = len(t.rows)
    for ri, row in enumerate(t.rows):
        if n <= 10 and ri < n - 1:
            for c in row.cells:
                for p in c.paragraphs:
                    p.paragraph_format.keep_with_next = True
    head = [c.text.strip() for c in t.rows[0].cells]
    for key, w in WIDTHS.items():
        if key in head:
            t.autofit = False
            grid = t._tbl.tblGrid.findall(qn('w:gridCol'))
            for g, x in zip(grid, w):
                g.set(qn('w:w'), str(int(x * 1440)))
            tw = t._tbl.tblPr.find(qn('w:tblW'))
            tw.set(qn('w:type'), 'dxa'); tw.set(qn('w:w'), str(int(sum(w) * 1440)))
            for row in t.rows:
                for c, x in zip(row.cells, w):
                    c.width = Inches(x)

# Salto antes de cada seccion principal despues del indice, y antes de la introduccion
for p in d.paragraphs:
    if p.style.name == 'Heading 2' and re.match(SALTOS, p.text):
        p.paragraph_format.page_break_before = True

# Caratula: mismo orden y jerarquia que la TA3
first = d.paragraphs[0]


def cover(txt, size=12, bold=False, italic=False, before=0, after=6):
    p = first.insert_paragraph_before()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before, p.paragraph_format.space_after = Pt(before), Pt(after)
    r = p.add_run(txt)
    r.font.name, r.font.size, r.font.bold, r.font.italic = FONT, Pt(size), bold, italic
    return p


p = first.insert_paragraph_before()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(40)
p.add_run().add_picture(os.path.join(DIA, 'logo_utp.png'), width=Inches(4.7))
cover('Universidad Tecnológica del Perú', 14, True, before=8, after=10)
cover('SEDE SAN JUAN DE LURIGANCHO', 12, True, after=10)
cover('INGENIERÍA DE SOFTWARE', 20, True, after=10)
cover('Herramientas de Desarrollo Profesional TIC - Sección 48774', 12, True, after=12)
cover(PORTADA, 18, True, after=12)
cover('Diseño e implementación de una solución automatizada con integración de tecnologías emergentes: chatbot con citas, RPA y panel en tiempo real para orientate.pe', 13, italic=True, after=16)
cover('Nombre del equipo', 12, True, after=2)
cover('GRUPO 6', 12, italic=True, after=10)
cover('Integrantes', 12, True, after=2)
cover('Vilcamiche Chávez, Gian Carlo (U21226585)', 12, italic=True, after=2)
cover('Aranibar Cabrera, Alvaro Jose', 12, italic=True, after=10)
cover('Herramientas usadas', 12, True, after=2)
cover('UiPath, n8n, Telegram, Google Gemini, Streamlit, Docker y GitHub Actions', 12, italic=True, after=10)
cover('Docente', 12, True, after=2)
cover('López Uribe, Roosevelt Vladimir', 12, italic=True, after=10)
cover('Repositorio', 12, True, after=2)
cover('https://github.com/giancarlovilch/final-hdpr', 12, italic=True, after=10)
cover('Fecha: 29 de noviembre de 2026', 12, after=2)
cover('Lima, Perú', 12, after=2)
last = cover('Ciclo 2026-II', 12, True, after=0)
last.add_run().add_break(WD_BREAK.PAGE)

# Numero de pagina al pie
fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
for kind, val in (('begin', None), (None, 'PAGE'), ('end', None)):
    r = fp.add_run()
    r.font.name, r.font.size = FONT, Pt(10)
    if kind:
        el = OxmlElement('w:fldChar')
        el.set(qn('w:fldCharType'), kind)
    else:
        el = OxmlElement('w:instrText')
        el.text = val
    r._r.append(el)
sec.different_first_page_header_footer = True

d.core_properties.title = ('Informe técnico' if TIPO == 'informe' else 'Propuesta inicial') + ' - Proyecto final - Grupo 6'
d.core_properties.author = 'GRUPO 6'
d.save(OUT)
print('ok', OUT, len(d.tables), 'tablas', len(d.inline_shapes), 'imagenes')
if faltan:
    print('FALTAN capturas (se omitieron):', ', '.join(faltan))
pdf = OUT[:-5] + '.pdf'
subprocess.check_call(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(DOCS, 'a_pdf.ps1'), OUT, pdf])
