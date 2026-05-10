from openpyxl import load_workbook, Workbook
from openpyxl.utils import get_column_letter

input_file = "2024.xlsx"
output_file = "output.xlsx"

# Read calculated values instead of formulas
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

for col, header in enumerate(headers, start=1):
    new_ws.cell(row=1, column=col, value=header)

current_category = ""
new_row = 2

for row in ws.iter_rows(min_row=1, values_only=True):
    col_b = row[1] if len(row) > 1 else None
    col_c = row[2] if len(row) > 2 else None
    col_g = row[6] if len(row) > 6 else None
    col_h = row[7] if len(row) > 7 else None

    if not any(row):
        continue

    if isinstance(col_b, str) and "ໝວດ" in col_b:
        current_category = col_b.strip()
        continue

    if not col_b:
        continue

    material_name = str(col_b).strip()

    if material_name.startswith("ຍອດ") or material_name.startswith("ລວມ"):
        continue

    if isinstance(col_g, str):
        col_g = 0

    if isinstance(col_h, str):
        col_h = 0

    new_ws.cell(new_row, 1, material_name)
    new_ws.cell(new_row, 2, material_name)
    new_ws.cell(new_row, 3, "")
    new_ws.cell(new_row, 4, current_category)
    new_ws.cell(new_row, 5, col_c if col_c else "")
    new_ws.cell(new_row, 6, col_h if col_h is not None else 0)
    new_ws.cell(new_row, 7, col_g if col_g is not None else 0)
    new_ws.cell(new_row, 8, 10)
    new_ws.cell(new_row, 9, "Yes")
    new_ws.cell(new_row, 10, "No")
    new_ws.cell(new_row, 11, "NO")
    new_ws.cell(new_row, 12, "Average")

    new_row += 1

for column_cells in new_ws.columns:
    length = max(len(str(cell.value)) if cell.value else 0 for cell in column_cells)
    new_ws.column_dimensions[get_column_letter(column_cells[0].column)].width = min(length + 5, 50)

new_wb.save(output_file)

print(f"Saved: {output_file}")
