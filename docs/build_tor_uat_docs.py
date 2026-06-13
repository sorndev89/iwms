from __future__ import annotations

from pathlib import Path
from typing import Iterable, Sequence

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT_DIR = Path(__file__).resolve().parent
TOR_PATH = OUT_DIR / "TOR_WMS_Nampapa_LAO.docx"
UAT_PATH = OUT_DIR / "UAT_WMS_Nampapa_LAO.docx"

FONT = "Phetsarath OT"
FONT_FALLBACK = "Noto Sans Lao"
BLUE = RGBColor(46, 116, 181)
DARK_BLUE = RGBColor(31, 77, 120)
INK = RGBColor(20, 30, 40)
MUTED = RGBColor(92, 102, 112)
LIGHT_FILL = "F2F4F7"
BLUE_FILL = "E8EEF5"
WHITE = "FFFFFF"
DATE_LAO = "25 ພຶດສະພາ 2026"
DEVELOPER_NAME = "ບໍລິສັດ ສອນເທັກ ອິນໂນເວຊັ່ນ ຈຳກັດຜູ້ດຽວ"
DEVELOPER_PHONE = "020 28729723"
CLIENT_NAME = "ລັດວິສາຫະກິດ ນ້ຳປະປາ ແຂວງອຸດົມໄຊ"
RESPONSIBLE_COMMITTEE = "ຄະນະຮັບຜິດຊອບ"


def set_run_font(run, size: float | None = None, bold: bool | None = None,
                 color: RGBColor | None = None, italic: bool | None = None):
    run.font.name = FONT
    run._element.rPr.rFonts.set(qn("w:ascii"), FONT)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
    run._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    run._element.rPr.rFonts.set(qn("w:cs"), FONT)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color is not None:
        run.font.color.rgb = color


def set_cell_shading(cell, fill: str):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_table_width(table, widths: Sequence[int]):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    tbl = table._tbl
    tbl_pr = tbl.tblPr
    tbl_w = tbl_pr.first_child_found_in("w:tblW")
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(sum(widths)))
    tbl_w.set(qn("w:type"), "dxa")

    grid = tbl.tblGrid
    if grid is None:
        grid = OxmlElement("w:tblGrid")
        tbl.append(grid)
    for child in list(grid):
        grid.remove(child)
    for w in widths:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(w))
        grid.append(col)

    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            width = widths[min(idx, len(widths) - 1)]
            tc_pr = cell._tc.get_or_add_tcPr()
            tc_w = tc_pr.first_child_found_in("w:tcW")
            if tc_w is None:
                tc_w = OxmlElement("w:tcW")
                tc_pr.append(tc_w)
            tc_w.set(qn("w:w"), str(width))
            tc_w.set(qn("w:type"), "dxa")
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell)


def set_table_borders(table, color="B7C1CC", size="6"):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = f"w:{edge}"
        border = borders.find(qn(tag))
        if border is None:
            border = OxmlElement(tag)
            borders.append(border)
        border.set(qn("w:val"), "single")
        border.set(qn("w:sz"), size)
        border.set(qn("w:space"), "0")
        border.set(qn("w:color"), color)


def add_page_border(paragraph, color="2E74B5"):
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is None:
        p_bdr = OxmlElement("w:pBdr")
        p_pr.append(p_bdr)
    bottom = p_bdr.find(qn("w:bottom"))
    if bottom is None:
        bottom = OxmlElement("w:bottom")
        p_bdr.append(bottom)
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "12")
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), color)


def setup_document(title: str, subtitle: str, doc_type: str) -> Document:
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = FONT
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    normal._element.rPr.rFonts.set(qn("w:cs"), FONT)
    normal.font.size = Pt(11)
    normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.1

    for style_name, size, color, before, after in [
        ("Heading 1", 16, BLUE, 16, 8),
        ("Heading 2", 13, BLUE, 12, 6),
        ("Heading 3", 12, DARK_BLUE, 8, 4),
    ]:
        st = styles[style_name]
        st.font.name = FONT
        st._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
        st._element.rPr.rFonts.set(qn("w:cs"), FONT)
        st.font.size = Pt(size)
        st.font.color.rgb = color
        st.font.bold = True
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.line_spacing = 1.1

    header = section.header.paragraphs[0]
    header.text = f"{doc_type} | ລະບົບຈັດການສາງ IWMS Nampapa"
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    set_run_font(header.runs[0], 9, color=MUTED)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = footer.add_run("ເອກະສານສຳລັບການກວດຮັບ ແລະ ນຳໃຊ້ພາຍໃນ")
    set_run_font(run, 9, color=MUTED)

    add_cover(doc, title, subtitle, doc_type)
    return doc


def add_cover(doc: Document, title: str, subtitle: str, doc_type: str):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run("ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ")
    set_run_font(r, 13, bold=True, color=INK)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(24)
    r = p.add_run("ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ")
    set_run_font(r, 12, bold=True, color=INK)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(8)
    r = p.add_run(doc_type)
    set_run_font(r, 13, bold=True, color=MUTED)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(6)
    r = p.add_run(title)
    set_run_font(r, 22, bold=True, color=BLUE)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(18)
    r = p.add_run(subtitle)
    set_run_font(r, 13, bold=True, color=DARK_BLUE)
    add_page_border(p)

    meta = [
        ("ຊື່ລະບົບ", "Integrated Warehouse Management System (IWMS) - Nampapa"),
        ("ຜູ້ນຳໃຊ້ລະບົບ", CLIENT_NAME),
        ("ຜູ້ພັດທະນາລະບົບ", f"{DEVELOPER_NAME} | ເບີໂທ: {DEVELOPER_PHONE}"),
        ("ສະບັບ", "Version 1.0"),
        ("ວັນທີຈັດທຳ", DATE_LAO),
        ("ສະຖານະເອກະສານ", "ຮ່າງສຳລັບການພິຈາລະນາ ແລະ ກວດຮັບ"),
    ]
    add_kv_table(doc, meta, widths=[2500, 6860], header_fill=BLUE_FILL)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16)
    p.paragraph_format.space_after = Pt(8)
    r = p.add_run("ໝາຍເຫດ: ")
    set_run_font(r, 11, bold=True, color=DARK_BLUE)
    r = p.add_run("ເອກະສານນີ້ຈັດທຳເພື່ອເປັນແນວທາງທາງການ ສຳລັບການກຳນົດຂອບເຂດວຽກ, ການທົດສອບ ແລະ ການກວດຮັບລະບົບ.")
    set_run_font(r, 11, color=INK)
    doc.add_page_break()


def add_kv_table(doc: Document, rows: Sequence[tuple[str, str]], widths: Sequence[int], header_fill=LIGHT_FILL):
    table = doc.add_table(rows=len(rows), cols=2)
    set_table_width(table, widths)
    set_table_borders(table)
    for i, (label, value) in enumerate(rows):
        cells = table.rows[i].cells
        cells[0].text = ""
        cells[1].text = ""
        set_cell_shading(cells[0], header_fill)
        for cell in cells:
            set_cell_margins(cell, top=100, bottom=100, start=140, end=140)
        r = cells[0].paragraphs[0].add_run(label)
        set_run_font(r, 10.5, bold=True, color=DARK_BLUE)
        r = cells[1].paragraphs[0].add_run(value)
        set_run_font(r, 10.5, color=INK)
    doc.add_paragraph()
    return table


def add_table(doc: Document, headers: Sequence[str], rows: Sequence[Sequence[str]],
              widths: Sequence[int], header_fill=LIGHT_FILL):
    table = doc.add_table(rows=1, cols=len(headers))
    set_table_width(table, widths)
    set_table_borders(table)
    for idx, header in enumerate(headers):
        cell = table.rows[0].cells[idx]
        set_cell_shading(cell, header_fill)
        set_cell_margins(cell, top=110, bottom=110, start=120, end=120)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(header)
        set_run_font(r, 9.5, bold=True, color=DARK_BLUE)
    for row_data in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row_data):
            cell = cells[idx]
            set_cell_margins(cell, top=90, bottom=90, start=120, end=120)
            p = cell.paragraphs[0]
            if idx == 0 and len(value) <= 8:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(str(value))
            set_run_font(r, 9.2, color=INK)
    doc.add_paragraph()
    return table


def h1(doc, text):
    p = doc.add_paragraph(text, style="Heading 1")
    for run in p.runs:
        set_run_font(run, 16, bold=True, color=BLUE)


def h2(doc, text):
    p = doc.add_paragraph(text, style="Heading 2")
    for run in p.runs:
        set_run_font(run, 13, bold=True, color=BLUE)


def para(doc, text: str, bold_prefix: str | None = None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.1
    if bold_prefix and text.startswith(bold_prefix):
        r = p.add_run(bold_prefix)
        set_run_font(r, 11, bold=True, color=DARK_BLUE)
        r = p.add_run(text[len(bold_prefix):])
        set_run_font(r, 11, color=INK)
    else:
        r = p.add_run(text)
        set_run_font(r, 11, color=INK)
    return p


def bullets(doc, items: Iterable[str]):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.left_indent = Inches(0.5)
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(item)
        set_run_font(r, 10.5, color=INK)


def numbered(doc, items: Iterable[str]):
    for item in items:
        p = doc.add_paragraph(style="List Number")
        p.paragraph_format.left_indent = Inches(0.5)
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(item)
        set_run_font(r, 10.5, color=INK)


def add_signature_table(doc: Document):
    h2(doc, "ພາກລົງນາມຮັບຮອງ")
    para(doc, f"ຜູ້ນຳໃຊ້ລະບົບ: {CLIENT_NAME}")
    para(doc, f"ຜູ້ພັດທະນາລະບົບ: {DEVELOPER_NAME} | ເບີໂທ: {DEVELOPER_PHONE}")

    table = doc.add_table(rows=6, cols=2)
    set_table_width(table, [5600, 3760])
    set_table_borders(table)

    headers = [RESPONSIBLE_COMMITTEE, "ຜູ້ພັດທະນາລະບົບ"]
    for idx, header in enumerate(headers):
        cell = table.rows[0].cells[idx]
        set_cell_shading(cell, BLUE_FILL)
        set_cell_margins(cell, top=120, bottom=120, start=140, end=140)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(header)
        set_run_font(r, 11, bold=True, color=DARK_BLUE)

    left_lines = [
        "1. ຊື່-ນາມສະກຸນ: ................................................\nຕຳແໜ່ງ: ............................................................\nລາຍເຊັນ: ...........................................................\nວັນທີ: ....../....../......",
        "2. ຊື່-ນາມສະກຸນ: ................................................\nຕຳແໜ່ງ: ............................................................\nລາຍເຊັນ: ...........................................................\nວັນທີ: ....../....../......",
        "3. ຊື່-ນາມສະກຸນ: ................................................\nຕຳແໜ່ງ: ............................................................\nລາຍເຊັນ: ...........................................................\nວັນທີ: ....../....../......",
        "4. ຊື່-ນາມສະກຸນ: ................................................\nຕຳແໜ່ງ: ............................................................\nລາຍເຊັນ: ...........................................................\nວັນທີ: ....../....../......",
    ]

    for row_idx, text in enumerate(left_lines, start=1):
        left = table.rows[row_idx].cells[0]
        set_cell_margins(left, top=120, bottom=120, start=140, end=140)
        p = left.paragraphs[0]
        r = p.add_run(text)
        set_run_font(r, 10, color=INK)

    dev_cell = table.cell(1, 1)
    for row_idx in range(2, 5):
        dev_cell = dev_cell.merge(table.cell(row_idx, 1))
    set_cell_margins(dev_cell, top=120, bottom=120, start=140, end=140)
    p = dev_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(
        f"{DEVELOPER_NAME}\n\n"
        "ຕົວແທນຜູ້ພັດທະນາລະບົບ\n\n\n"
        "ຊື່-ນາມສະກຸນ: ................................\n"
        "ຕຳແໜ່ງ: ............................................\n"
        "ລາຍເຊັນ: ...........................................\n"
        "ວັນທີ: ....../....../......\n"
        f"ເບີໂທ: {DEVELOPER_PHONE}"
    )
    set_run_font(r, 10, color=INK)

    note_left = table.rows[5].cells[0]
    note_right = table.rows[5].cells[1]
    set_cell_shading(note_left, LIGHT_FILL)
    set_cell_shading(note_right, LIGHT_FILL)
    for cell, text in [
        (note_left, f"ຝ່າຍຜູ້ນຳໃຊ້ລະບົບ: {CLIENT_NAME}"),
        (note_right, f"ຝ່າຍຜູ້ພັດທະນາ: {DEVELOPER_NAME}"),
    ]:
        set_cell_margins(cell, top=90, bottom=90, start=140, end=140)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(text)
        set_run_font(r, 9.5, bold=True, color=DARK_BLUE)
    doc.add_paragraph()


def build_tor():
    doc = setup_document(
        "ເອກະສານຂອບເຂດວຽກ (Terms of Reference)",
        "ສຳລັບລະບົບຈັດການສາງ IWMS Nampapa",
        "TOR",
    )

    h1(doc, "1. ພື້ນຫຼັງ ແລະ ເຫດຜົນ")
    para(doc, "ລະບົບຈັດການສາງ IWMS Nampapa ຖືກພັດທະນາເພື່ອສະໜອງເຄື່ອງມືດິຈິຕອນສຳລັບການຄວບຄຸມວັດສະດຸ, ການຈັດຊື້, ການຮັບເຄື່ອງ, ການເບີກຈ່າຍ, ການກວດນັບ ແລະ ການລາຍງານ. ລະບົບນີ້ມີເປົ້າໝາຍໃນການຫຼຸດການເຮັດວຽກແບບເອກະສານກະດາດ, ເພີ່ມຄວາມແມ່ນຍຳຂອງສະຕ໋ອກ ແລະ ສ້າງຫຼັກຖານການກວດສອບຍ້ອນຫຼັງ.")
    para(doc, "ເອກະສານ TOR ສະບັບນີ້ກຳນົດຂອບເຂດວຽກ, ຄວາມຕ້ອງການທາງເຕັກນິກ, ຂໍ້ກຳນົດດ້ານການດຳເນີນງານ, ຜົນງານທີ່ຕ້ອງສົ່ງມອບ ແລະ ເງື່ອນໄຂການກວດຮັບ.")

    h1(doc, "2. ວັດຖຸປະສົງ")
    bullets(doc, [
        "ຈັດຕັ້ງລະບົບກາງສຳລັບບໍລິຫານຂໍ້ມູນວັດສະດຸ, ສາງ, ບ່ອນເກັບ, ໜ່ວຍນັບ, ປະເພດວັດສະດຸ, ຜູ້ສະໜອງ, ລູກຄ້າ ແລະ ຂໍ້ມູນສາຂາ.",
        "ຄວບຄຸມວົງຈອນການຈັດຊື້ ຕັ້ງແຕ່ໃບສັ່ງຊື້ (PO) ຫາໃບຮັບເຄື່ອງ (GRN).",
        "ຄວບຄຸມວົງຈອນການເບີກຈ່າຍ ຕັ້ງແຕ່ໃບຮ້ອງຂໍວັດຖຸ (MR) ຫາໃບເບີກເຄື່ອງ (GIN).",
        "ສະໜອງລາຍງານສຳລັບການຕິດຕາມ, ການກວດສອບ, ການຄິດໄລ່ມູນຄ່າສາງ ແລະ ການຕັດສິນໃຈ.",
        "ກຳນົດສິດຜູ້ໃຊ້ ແລະ ບັນທຶກ Audit Trail ເພື່ອຄວາມໂປ່ງໃສ.",
    ])

    h1(doc, "3. ຂອບເຂດລະບົບ")
    add_table(doc, ["ລຳດັບ", "ໂມດູນ", "ຂອບເຂດວຽກຫຼັກ"], [
        ("1", "Dashboard & Notifications", "ສະແດງພາບລວມສະຕ໋ອກ, ລາຍການລໍຖ້າ, ແຈ້ງເຕືອນ low stock ແລະ ການແຈ້ງເຕືອນອື່ນໆ."),
        ("2", "Master Data", "ບໍລິຫານວັດສະດຸ, ໝວດໝູ່, ໜ່ວຍນັບ, ສາງ, ບ່ອນເກັບ, ຜູ້ສະໜອງ, ລູກຄ້າ, ສາຂາ, Job ແລະ Chart of Accounts."),
        ("3", "Procurement", "ສ້າງ, ແກ້ໄຂ, ອະນຸມັດ, ຕິດຕາມ PO ແລະ ບັນທຶກ GRN ເພື່ອເພີ່ມສະຕ໋ອກ."),
        ("4", "Issuance", "ສ້າງ MR, ການອະນຸມັດ, ການຈ່າຍ GIN, ກວດສອບສະຕ໋ອກກ່ອນຈ່າຍ ແລະ ຕັດຍອດ FIFO/ຕາມບ່ອນເກັບ."),
        ("5", "Inventory", "ກວດສອບຍອດຄົງເຫຼືອ, ປະຫວັດທຸລະກຳ, ໂອນຍ້າຍ, ປັບປຸງສະຕ໋ອກ ແລະ cycle count."),
        ("6", "Reports", "ລາຍງານ inventory summary, low stock, valuation, PO status, GRN, MR status, GIN, adjustments, material balance ແລະ expense reports."),
        ("7", "Security & Settings", "JWT authentication, roles/permissions, users, company profile, templates, system settings, audit logs."),
    ], [900, 2400, 6060])

    h1(doc, "4. ຂໍ້ກຳນົດດ້ານ Functional Requirements")
    requirements = [
        ("FR-01", "Authentication", "ຜູ້ໃຊ້ຕ້ອງສາມາດ login ດ້ວຍ email, username ຫຼື phone number; ລະບົບຕ້ອງໃຊ້ token ແລະ refresh token."),
        ("FR-02", "Role & Permission", "ຕ້ອງກຳນົດສິດແບບ role-based ສຳລັບ admin, ພະນັກງານສາງ, ບັນຊີສາງ, ຜູ້ອະນຸມັດ ແລະ ຜູ້ເບິ່ງລາຍງານ."),
        ("FR-03", "Material Master", "ຕ້ອງບັນທຶກຊື່ລາວ, ຊື່ອັງກິດ, barcode, category, unit, avg cost, reorder point, lot/expiry setting ແລະ image."),
        ("FR-04", "Stock Receiving", "ການຮັບເຄື່ອງຜ່ານ GRN ຕ້ອງເພີ່ມຍອດສະຕ໋ອກ, ບັນທຶກ transaction IN, lot number, unit cost ແລະ location."),
        ("FR-05", "Stock Issuing", "ການເບີກຈ່າຍຜ່ານ GIN ຕ້ອງກວດຈຳນວນກ່ອນຈ່າຍ, ບໍ່ອະນຸຍາດຈ່າຍເກີນຄົງເຫຼືອ ແລະບັນທຶກ transaction OUT."),
        ("FR-06", "Stock Transfer", "ຕ້ອງຮອງຮັບການໂອນຍ້າຍລະຫວ່າງສາງ ຫຼື ບ່ອນເກັບ ພ້ອມເລກເອກະສານ ແລະສະຖານະການໂອນ."),
        ("FR-07", "Adjustment & Cycle Count", "ຕ້ອງສ້າງແຜນກວດນັບ, ບັນທຶກຜົນນັບ, ຄິດໄລ່ variance ແລະປັບຍອດສະຕ໋ອກຢ່າງມີເຫດຜົນ."),
        ("FR-08", "Reports & Export", "ທຸກລາຍງານຫຼັກຕ້ອງມີ filter, search, preview ແລະ export Excel/PDF ເມື່ອໜ້າງານຮອງຮັບ."),
        ("FR-09", "Audit Trail", "ການສ້າງ, ແກ້ໄຂ, ລົບ ແລະການ login/logout ຕ້ອງບັນທຶກໄວ້ພ້ອມ user, IP, timestamp ແລະລາຍລະອຽດການປ່ຽນແປງ."),
        ("FR-10", "Accounting Linkage", "ລະບົບຄວນສາມາດສ້າງ journal entry ຫຼື ຂໍ້ມູນມູນຄ່າທາງບັນຊີສຳລັບ GRN, GIN, PO ແລະ Adjustment ຕາມການຕັ້ງຄ່າບັນຊີ."),
    ]
    add_table(doc, ["ລະຫັດ", "ຫົວຂໍ້", "ຂໍ້ກຳນົດ"], requirements, [1200, 2100, 6060])

    h1(doc, "5. ຂໍ້ກຳນົດດ້ານ Non-Functional Requirements")
    add_table(doc, ["ດ້ານ", "ຂໍ້ກຳນົດຂັ້ນຕ່ຳ"], [
        ("ປະສິດທິພາບ", "ການໂຫຼດລາຍການທົ່ວໄປຄວນຕອບສະໜອງໄດ້ພາຍໃນເວລາທີ່ເໝາະສົມຕາມປະລິມານຂໍ້ມູນ; ຕ້ອງມີ pagination ແລະ filter ສຳລັບຂໍ້ມູນຈຳນວນຫຼາຍ."),
        ("ຄວາມປອດໄພ", "ຕ້ອງມີ authentication, authorization, password hashing, token expiration, permission check ແລະ ບໍ່ເຜີຍຂໍ້ມູນລັບໃນ response."),
        ("ຄວາມຖືກຕ້ອງ", "ການຮັບ, ຈ່າຍ, ໂອນ ແລະ ປັບສະຕ໋ອກຕ້ອງມີ transaction control ເພື່ອປ້ອງກັນຍອດຜິດ."),
        ("ຄວາມສາມາດຂະຫຍາຍ", "ໂຄງສ້າງ API ແລະ database schema ຕ້ອງຮອງຮັບການເພີ່ມ module ໃນອະນາຄົດ."),
        ("ການໃຊ້ງານ", "UI ຕ້ອງໃຊ້ງ່າຍ, ຮອງຮັບພາສາລາວ, ມີຂໍ້ຄວາມເຕືອນ ແລະຟອມທີ່ຊັດເຈນ."),
        ("ການສຳຮອງຂໍ້ມູນ", "ຕ້ອງມີແນວທາງ backup/restore database ແລະການກວດສອບ integrity ກ່ອນນຳໃຊ້ຈິງ."),
    ], [2300, 7060])

    h1(doc, "6. ສະຖາປັດຕະຍະ ແລະ ເຕັກໂນໂລຊີ")
    add_table(doc, ["ຊັ້ນລະບົບ", "ເຕັກໂນໂລຊີ / ໜ້າທີ່"], [
        ("Frontend", "Nuxt/Vue SPA, Pinia store, Axios API client, Tailwind CSS, report export components."),
        ("Backend", "Node.js, Express, TypeScript, REST API under /api, middleware authentication/permission/validation."),
        ("Database", "MySQL, Drizzle ORM schema/migration, seeders ສຳລັບ master data ແລະ roles."),
        ("Security", "JWT access token, refresh token, bcrypt password hashing, RBAC permission JSON."),
        ("Testing", "Vitest unit/integration tests ສຳລັບ auth, inventory, workflow, controllers ແລະ services."),
        ("Deployment", "Build backend bundle ແລະ generate frontend static files ໃຫ້ backend serve ໃນ production."),
    ], [2300, 7060])

    h1(doc, "7. ຜົນງານທີ່ຕ້ອງສົ່ງມອບ")
    numbered(doc, [
        "Source code ຂອງ frontend, backend, schema, migrations, seeders ແລະ scripts ທີ່ຈຳເປັນ.",
        "Database schema ແລະ ຂໍ້ມູນ master data ເບື້ອງຕົ້ນ.",
        "ຄູ່ມືການນຳໃຊ້ພາສາລາວ ແລະ ເອກະສານທາງເຕັກນິກສຳລັບ admin.",
        "ເອກະສານ TOR, UAT test cases, UAT report ແລະ sign-off form.",
        "ບົດລາຍງານຜົນການທົດສອບ, bug list, ແລະສະຖານະການແກ້ໄຂ.",
        "ຊຸດ deployment/build ພ້ອມຄຳແນະນຳການຕິດຕັ້ງ.",
    ])

    h1(doc, "8. ເງື່ອນໄຂການກວດຮັບ")
    add_table(doc, ["ລຳດັບ", "ເງື່ອນໄຂ", "ເກນການຮັບ"], [
        ("1", "Functional completeness", "Module ຫຼັກທີ່ກຳນົດໃນ TOR ຕ້ອງໃຊ້ງານໄດ້ ແລະຜ່ານ UAT ຕາມ test cases ທີ່ອະນຸມັດ."),
        ("2", "Stock accuracy", "ການ IN/OUT/ADJ/TRANSFER ຕ້ອງສະທ້ອນໃນ stock balance ແລະ transaction history ຖືກຕ້ອງ."),
        ("3", "Security", "ຜູ້ໃຊ້ທີ່ບໍ່ມີສິດຕ້ອງບໍ່ເຂົ້າໜ້າ ຫຼື API ທີ່ຈຳກັດໄດ້."),
        ("4", "Reports", "ລາຍງານສຳຄັນຕ້ອງສະແດງຂໍ້ມູນຕາມ filter ແລະ export ໄດ້ຕາມຮູບແບບທີ່ກຳນົດ."),
        ("5", "Documentation", "ຕ້ອງມີຄູ່ມື, TOR, UAT ແລະເອກະສານສົ່ງມອບຄົບຖ້ວນ."),
    ], [900, 2500, 5960])

    h1(doc, "9. ໜ້າທີ່ຄວາມຮັບຜິດຊອບ")
    add_table(doc, ["ພາກສ່ວນ", "ຄວາມຮັບຜິດຊອບ"], [
        (CLIENT_NAME, "ກຳນົດຄວາມຕ້ອງການ, ສະໜອງຂໍ້ມູນ master data, ຕັ້ງຄະນະ UAT ແລະລົງນາມກວດຮັບ."),
        (DEVELOPER_NAME, "ພັດທະນາ, ແກ້ໄຂ bug, ຈັດທຳເອກະສານ, ສົ່ງມອບ source code ແລະສະໜັບສະໜູນ UAT."),
        ("ຜູ້ໃຊ້ທົດສອບ", "ດຳເນີນ test cases, ບັນທຶກຜົນ, ແຈ້ງ bug ແລະໃຫ້ຂໍ້ເຫັນຕາມຂັ້ນຕອນ."),
        ("ຜູ້ອະນຸມັດ", "ກວດສອບຜົນ UAT ແລະລົງນາມຮັບຮອງກ່ອນ Go-live."),
    ], [2600, 6760])

    h1(doc, "10. ຂໍ້ຈຳກັດ ແລະ ຂໍ້ຍົກເວັ້ນ")
    bullets(doc, [
        "ລະບົບບໍ່ຄວນຖືກນຳໃຊ້ເປັນລະບົບບັນຊີສົມບູນແບບ ຫາກຍັງບໍ່ມີການກວດຢືນຢັນກັບນະໂຍບາຍບັນຊີຂອງອົງກອນ.",
        "ການ migrate ຂໍ້ມູນເກົ່າຕ້ອງມີແຜນກວດສອບ ແລະ reconciliation ແຍກຕ່າງຫາກ.",
        "ການເຊື່ອມຕໍ່ກັບ ERP ຫຼື external systems ບໍ່ຢູ່ໃນ scope ຫາກບໍ່ໄດ້ລະບຸເພີ່ມເຕີມ.",
    ])
    add_signature_table(doc)
    doc.save(TOR_PATH)


def build_uat():
    doc = setup_document(
        "ເອກະສານທົດສອບ ແລະ ກວດຮັບລະບົບ (UAT)",
        "ສຳລັບລະບົບຈັດການສາງ IWMS Nampapa",
        "UAT",
    )

    h1(doc, "1. ຈຸດປະສົງຂອງ UAT")
    para(doc, "User Acceptance Testing (UAT) ແມ່ນຂັ້ນຕອນການທົດສອບໂດຍຜູ້ໃຊ້ຈິງ ເພື່ອຢືນຢັນວ່າລະບົບ IWMS Nampapa ສາມາດຕອບສະໜອງຂະບວນການທຳງານຂອງອົງກອນ ແລະພ້ອມສຳລັບການນຳໃຊ້ຈິງ.")
    bullets(doc, [
        "ຢືນຢັນວ່າ feature ຫຼັກຕາມ TOR ໃຊ້ງານໄດ້ຖືກຕ້ອງ.",
        "ກວດສອບຄວາມຖືກຕ້ອງຂອງຍອດສະຕ໋ອກ ແລະ transaction history.",
        "ກວດສອບສິດຜູ້ໃຊ້, report, export, audit trail ແລະ workflow approval.",
        "ບັນທຶກ defect ແລະຂໍ້ສະເໜີປັບປຸງກ່ອນ Go-live.",
    ])

    h1(doc, "2. ຂອບເຂດການທົດສອບ")
    add_table(doc, ["ລຳດັບ", "ກຸ່ມການທົດສອບ", "ລາຍລະອຽດ"], [
        ("1", "Login & Permissions", "Login, logout, token verification, role-based access, menu visibility ແລະ API permission."),
        ("2", "Master Data", "CRUD ສຳລັບ materials, categories, units, warehouses, locations, suppliers, customers, branches, jobs."),
        ("3", "Procurement", "PO creation, approval/status, GRN receiving, stock increment, PO status update."),
        ("4", "Issuance", "MR creation/approval, GIN issue, stock validation, stock deduction, MR status update."),
        ("5", "Inventory", "Stock list, transactions, transfer, adjustment, cycle count, low-stock logic."),
        ("6", "Reports", "Inventory summary, valuation, low stock, PO/GRN/MR/GIN reports, audit/accounting reports, export."),
        ("7", "Settings & Audit", "Company/settings, roles/users, audit log, notification behavior."),
    ], [900, 2500, 5960])

    h1(doc, "3. ບົດບາດຜູ້ຮ່ວມທົດສອບ")
    add_table(doc, ["ບົດບາດ", "ໜ້າທີ່"], [
        ("UAT Coordinator", "ຈັດຕາຕະລາງ UAT, ແຈກຢາຍ test cases, ຕິດຕາມ defect ແລະສະຫຼຸບຜົນ."),
        ("Warehouse User", "ທົດສອບການຮັບ, ຈ່າຍ, ໂອນ, ປັບຍອດ ແລະກວດນັບສາງ."),
        ("Accounting/Inventory Accountant", "ທົດສອບ valuation, material balance, expense reports ແລະ account settings."),
        ("Procurement Officer", "ທົດສອບ PO, supplier, GRN ແລະ PO status reports."),
        ("Approver/Manager", "ທົດສອບ approval flow, dashboards, notifications ແລະ management reports."),
        ("System Admin", "ທົດສອບ users, roles, permissions, settings, backup/readiness checks."),
    ], [3000, 6360])

    h1(doc, "4. ເງື່ອນໄຂກ່ອນເລີ່ມ UAT")
    numbered(doc, [
        "ລະບົບ backend, frontend ແລະ database ຕ້ອງ deploy ໃນ UAT environment ທີ່ກຳນົດ.",
        "ຂໍ້ມູນ master data ເຊັ່ນ ວັດສະດຸ, ສາງ, ບ່ອນເກັບ, ຜູ້ສະໜອງ, ໜ່ວຍນັບ ແລະ roles ຕ້ອງຖືກ seed ຫຼື import ແລ້ວ.",
        "ຜູ້ທົດສອບທຸກບົດບາດຕ້ອງມີ account ແລະ permission ກົງກັບບົດບາດ.",
        "ຕ້ອງມີ test data ສຳລັບ PO, GRN, MR, GIN, adjustment, cycle count ແລະ reports.",
        "ຕ້ອງມີແບບຟອມ defect log ແລະຜູ້ຮັບຜິດຊອບແກ້ໄຂ.",
    ])

    h1(doc, "5. ເກນການຜ່ານ/ບໍ່ຜ່ານ")
    add_table(doc, ["ສະຖານະ", "ຄວາມໝາຍ"], [
        ("PASS", "ຜົນການທົດສອບຖືກຕ້ອງຕາມ expected result ແລະບໍ່ພົບ defect ທີ່ກະທົບການນຳໃຊ້."),
        ("FAIL", "ຜົນການທົດສອບບໍ່ກົງ expected result ຫຼືມີ defect ທີ່ຕ້ອງແກ້ໄຂ."),
        ("BLOCKED", "ບໍ່ສາມາດທົດສອບໄດ້ ເນື່ອງຈາກ environment, permission, data ຫຼື dependency ບໍ່ພ້ອມ."),
        ("N/A", "ບໍ່ກ່ຽວຂ້ອງກັບ scope ຫຼື role ຂອງຜູ້ທົດສອບນັ້ນ."),
    ], [1700, 7660])

    h1(doc, "6. UAT Test Cases ລະອຽດ")
    test_cases = [
        ("UAT-001", "Login ແລະ Logout", "ເຂົ້າລະບົບດ້ວຍ user ຖືກຕ້ອງ; logout.", "ເຂົ້າ dashboard ໄດ້, token ຖືກສ້າງ, logout ແລ້ວກັບ login page.", " "),
        ("UAT-002", "Permission Menu", "Login ດ້ວຍ role ພະນັກງານສາງ; ກວດ menu.", "ເຫັນແຕ່ເມນູທີ່ role ມີສິດ; API ທີ່ບໍ່ມີສິດຕ້ອງ 403.", " "),
        ("UAT-003", "ສ້າງ Material", "ເພີ່ມວັດສະດຸໃໝ່ພ້ອມ category, unit, barcode, reorder point.", "ບັນທຶກສຳເລັດ, ຄົ້ນຫາໄດ້, barcode ບໍ່ຊ້ຳ.", " "),
        ("UAT-004", "Import Materials", "ນຳເຂົ້າວັດສະດຸຈາກ template Excel.", "ຂໍ້ມູນຖືກ import; error row ຕ້ອງລາຍງານຊັດເຈນ.", " "),
        ("UAT-005", "ສ້າງ PO", "ສ້າງໃບສັ່ງຊື້ພ້ອມ supplier, warehouse, item, qty, unit price.", "PO number ຖືກ generate, total amount ຖືກຕ້ອງ, status ຖືກຕັ້ງ.", " "),
        ("UAT-006", "GRN ຮັບເຄື່ອງ", "ຮັບເຄື່ອງອີງຈາກ PO ພ້ອມ lot/location/unit cost.", "stock ເພີ່ມ, transaction IN ຖືກບັນທຶກ, PO status update.", " "),
        ("UAT-007", "ສ້າງ MR", "ສ້າງໃບຮ້ອງຂໍວັດຖຸສຳລັບ job/warehouse.", "MR number ຖືກ generate, items ຖືກຕ້ອງ, status ເລີ່ມຕົ້ນຕາມ workflow.", " "),
        ("UAT-008", "GIN ຈ່າຍເຄື່ອງພຽງພໍ", "ຈ່າຍວັດສະດຸຈາກ MR ເມື່ອ stock ພຽງພໍ.", "stock ຖືກຕັດ, transaction OUT ຖືກບັນທຶກ, MR status issued.", " "),
        ("UAT-009", "GIN ຈ່າຍເກີນສະຕ໋ອກ", "ພະຍາຍາມຈ່າຍ qty ຫຼາຍກວ່າ stock.", "ລະບົບຕ້ອງປະຕິເສດ ແລະບໍ່ຕັດສະຕ໋ອກ.", " "),
        ("UAT-010", "Stock Transfer", "ໂອນວັດສະດຸຈາກສາງ A ໄປສາງ B.", "ຍອດຕົ້ນທາງຫຼຸດ, ປາຍທາງເພີ່ມ ຫຼືສະຖານະຕາມ workflow ຖືກຕ້ອງ.", " "),
        ("UAT-011", "Adjustment", "ປັບຍອດ + ແລະ - ພ້ອມເຫດຜົນ.", "stock ປ່ຽນຕາມ variance, adjustment record ແລະ transaction ADJ ຖືກສ້າງ.", " "),
        ("UAT-012", "Cycle Count", "ສ້າງແຜນກວດນັບ, ໃສ່ counted qty, finalize.", "variance ຖືກຄິດໄລ່ ແລະປັບ stock ຫຼັງ finalize.", " "),
        ("UAT-013", "Inventory Summary Report", "ເລືອກເດືອນ/ງວດ/ປີ ແລະ warehouse.", "ລາຍງານສະແດງ beginning, inward, outward, closing ຖືກຕ້ອງ.", " "),
        ("UAT-014", "Low Stock Report", "ຕັ້ງ reorder point ແລ້ວທຳໃຫ້ stock ຕ່ຳກວ່າເກນ.", "ລາຍການປາກົດໃນ low stock report/dashboard.", " "),
        ("UAT-015", "Inventory Valuation", "ເບິ່ງ valuation report ຫຼັງ GRN/GIN.", "ມູນຄ່າຄຳນວນຕາມ avg cost/unit cost ຖືກຕ້ອງ.", " "),
        ("UAT-016", "Export Excel/PDF", "ກົດ export ລາຍງານຫຼັກ.", "ໄຟລ໌ຖືກ download, ຕົວອັກສອນລາວອ່ານໄດ້, column ຄົບ.", " "),
        ("UAT-017", "Audit Log", "ສ້າງ/ແກ້ໄຂ master data ແລະ transaction.", "audit log ມີ user, action, table, record id, timestamp ແລະ old/new values.", " "),
        ("UAT-018", "User/Role Management", "ສ້າງ user ແລະ assign role.", "user login ໄດ້ ແລະ permission ກົງຕາມ role.", " "),
    ]
    add_table(doc, ["Test ID", "ຫົວຂໍ້", "ຂັ້ນຕອນທົດສອບ", "ຜົນທີ່ຄາດຫວັງ", "ຜົນ"], test_cases, [1000, 1600, 2850, 3110, 800])

    h1(doc, "7. Defect Log Template")
    add_table(doc, ["Defect ID", "Test ID", "ລາຍລະອຽດບັນຫາ", "Severity", "ຜູ້ຮັບຜິດຊອບ", "ສະຖານະ"], [
        ("DF-001", "", "", "Critical / High / Medium / Low", "", "Open / Fixed / Retest / Closed"),
        ("DF-002", "", "", "", "", ""),
        ("DF-003", "", "", "", "", ""),
        ("DF-004", "", "", "", "", ""),
    ], [1200, 1000, 3400, 1400, 1400, 960])

    h1(doc, "8. ສະຫຼຸບຜົນ UAT")
    add_table(doc, ["ລາຍການ", "ຈຳນວນ"], [
        ("Test cases ທັງໝົດ", ""),
        ("PASS", ""),
        ("FAIL", ""),
        ("BLOCKED", ""),
        ("Defects Critical/High ຄົງຄ້າງ", ""),
        ("ຜົນສະຫຼຸບ", "ຜ່ານ / ຜ່ານໂດຍມີເງື່ອນໄຂ / ບໍ່ຜ່ານ"),
    ], [4200, 5160])

    h1(doc, "9. ເງື່ອນໄຂການລົງນາມກວດຮັບ")
    bullets(doc, [
        "Test cases ສຳຄັນທີ່ກ່ຽວກັບ stock movement, permission ແລະ reports ຕ້ອງ PASS.",
        "ບໍ່ມີ defect ລະດັບ Critical ຫຼື High ຄົງຄ້າງໃນມື້ລົງນາມ.",
        "Defect ລະດັບ Medium/Low ທີ່ຍັງຄົງຄ້າງຕ້ອງມີແຜນແກ້ໄຂ ແລະກຳນົດຜູ້ຮັບຜິດຊອບ.",
        f"{CLIENT_NAME} ຕ້ອງຢືນຢັນວ່າ report ແລະ workflow ຫຼັກກົງກັບການໃຊ້ງານຈິງ.",
    ])
    add_signature_table(doc)
    doc.save(UAT_PATH)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_tor()
    build_uat()
    print(TOR_PATH)
    print(UAT_PATH)


if __name__ == "__main__":
    main()
