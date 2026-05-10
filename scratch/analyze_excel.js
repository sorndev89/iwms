const XLSX = require('./frontend/node_modules/xlsx/xlsx.js');
const fs = require('fs');

const workbook = XLSX.readFile('./ສັງລວມເຄື່ອງໃນສາງ ປີ 2024.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Get data as JSON with header
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

console.log("Sheet Name:", sheetName);
console.log("Headers (first 5 rows):");
data.slice(0, 10).forEach((row, i) => {
  console.log(`Row ${i}:`, row);
});
