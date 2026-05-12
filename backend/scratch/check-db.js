const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDb() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wms_db',
  });

  console.log('Checking notifications table...');
  const [rows] = await connection.execute('SELECT * FROM notifications');
  console.log('Notifications found:', rows.length);
  console.log(rows);

  await connection.end();
}

checkDb().catch(console.error);
