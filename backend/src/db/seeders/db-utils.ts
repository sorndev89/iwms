import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export async function getConnection() {
  return await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    multipleStatements: true,
  });
}

export async function truncateTable(connection: mysql.Connection, tableName: string) {
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  await connection.query(`TRUNCATE TABLE ${tableName}`);
  await connection.query('SET FOREIGN_KEY_CHECKS = 1');
}
