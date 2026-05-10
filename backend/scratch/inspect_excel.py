import openpyxl
import json

file_path = '/Users/macpro/Developer/Laravel+Vue/nampapa_odx_project/wms_news_nampapa/formatted_materials_import_update.xlsx'
wb = openpyxl.load_workbook(file_path, data_only=True)
ws = wb.active

data = []
headers = [cell.value for cell in ws[1]]

for row in ws.iter_rows(min_row=2, max_row=6, values_only=True):
    data.append(dict(zip(headers, row)))

print(json.dumps({"headers": headers, "rows": data}, indent=2, ensure_ascii=False))
