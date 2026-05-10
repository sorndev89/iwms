from openpyxl import load_workbook, Workbook
from openpyxl.utils import get_column_letter
from decimal import Decimal, InvalidOperation

input_file = "2024.xlsx"
output_file = "output.xlsx"

wb = load_workbook(input_file, data_only=True)
ws = wb.active

new_wb = Workbook()
new_ws = new_wb.active
new_ws.title = "Materials"

headers = [
    "ຊື່ວັດສະດຸ (ລາວ)", 
    "ຊື່ວັດສະດຸ (ອັງກິດ)",
    "ບາໂຄດ",
    "ໝວດໝູ່ (Category)",
    "ຫົວໜ່ວຍ (Unit)",
    "ຕົ້ນທຶນສະເລ່ຍ",
    "ຈຳນວນ ເລີ່ມຕົ້ນ (Initial Stock)",
    "ຈຸດສັ່ງຊື້ຄືນ",
    "ບັງຄັບ Lot (Yes/No)",
    "ຕິດຕາມວັນໝົດອາຍຸ (Yes/No)",
    "ວັນໝົດອາຍຸ (YYYY-MM-DD)",
    "ວິທີຄິດໄລ່ຕົ້ນທຶນ"
]

for i, h in enumerate(headers, start=1):
    new_ws.cell(row=1, column=i, value=h)

current_category = ""
new_row = 2

def safe_decimal(val):
    if val is None:
        return Decimal("0")
    try:
        s = str(val).replace(",", "").strip()
        if s in ["#VALUE!", "#DIV/0!", "None", ""]:
            return Decimal("0")
        return Decimal(s)
    except (InvalidOperation, ValueError):
        return Decimal("0")

for row in ws.iter_rows(min_row=1, values_only=True):

    col_b = row[1] if len(row) > 1 else None
    col_c = row[2] if len(row) > 2 else None
    col_g = row[6] if len(row) > 6 else None
    col_h = row[7] if len(row) > 7 else None

    if not any(v is not None and str(v).strip() != "" for v in row):
        continue

    if isinstance(col_b, str) and "ໝວດ" in col_b:
        current_category = col_b.strip()
        continue

    if col_b is None or str(col_b).strip() == "":
        continue

    material_name = str(col_b).strip()

    if material_name in ["ລວມ", "ຍອດລວມ", "TOTAL"]:
        continue

    qty = safe_decimal(col_g)
    cost = safe_decimal(col_h)

    new_ws.cell(new_row, 1, material_name)
    new_ws.cell(new_row, 2, material_name)
    new_ws.cell(new_row, 3, "")
    new_ws.cell(new_row, 4, current_category)
    new_ws.cell(new_row, 5, col_c if col_c is not None else "")
    new_ws.cell(new_row, 6, float(cost))
    new_ws.cell(new_row, 7, float(qty))
    new_ws.cell(new_row, 8, 10)
    new_ws.cell(new_row, 9, "Yes")
    new_ws.cell(new_row, 10, "No")
    new_ws.cell(new_row, 11, "NO")
    new_ws.cell(new_row, 12, "Average")

    new_row += 1

for column_cells in new_ws.columns:
    max_length = max(len(str(cell.value)) if cell.value else 0 for cell in column_cells)
    new_ws.column_dimensions[get_column_letter(column_cells[0].column)].width = min(max_length + 5, 60)

new_wb.save(output_file)

print("Completed")
