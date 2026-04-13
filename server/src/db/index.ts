import mysql from 'mysql2/promise';
import { config } from '../config/index.js';

export const pool = mysql.createPool({
  uri: config.database.url,
  decimalNumbers: true
});

export async function query(text: string, params?: any[]) {
  // Convert Postgres $X placeholders to MySQL ? placeholders
  const mysqlParams: any[] = [];
  const mysqlText = text.replace(/\$(\d+)/g, (match, indexStr) => {
    const origIndex = parseInt(indexStr) - 1;
    if (params && params.length > origIndex) {
      mysqlParams.push(params[origIndex]);
    }
    return '?';
  });

  const start = Date.now();
  // Using query or execute. execute provides prepared statements underneath
  const [rows, fields] = await pool.execute(mysqlText, mysqlParams);
  const duration = Date.now() - start;
  
  if (config.nodeEnv === 'development') {
    console.log('Executed query', { text: mysqlText.substring(0, 80), duration });
  }

  // To maintain compatibility with existing 'pg' destructuring expectations
  if (Array.isArray(rows)) {
    return { rows, rowCount: rows.length };
  } else {
    // It's an OkPacket/ResultSetHeader from an INSERT, UPDATE, or DELETE
    return { 
      rows: [], 
      rowCount: (rows as mysql.ResultSetHeader).affectedRows, 
      insertId: (rows as mysql.ResultSetHeader).insertId 
    };
  }
}

export async function getClient() {
  const connection = await pool.getConnection();
  return {
    ...connection,
    release: () => connection.release(),
    query: async (text: string, params?: unknown[]) => {
       const mysqlParams: any[] = [];
       const mysqlText = text.replace(/\$(\d+)/g, (match, indexStr) => {
         const origIndex = parseInt(indexStr) - 1;
         if (params && params.length > origIndex) {
           mysqlParams.push(params[origIndex]);
         }
         return '?';
       });
       const [rows] = await connection.execute(mysqlText, mysqlParams);
       if (Array.isArray(rows)) {
         return { rows, rowCount: rows.length };
       } else {
         return { rows: [], rowCount: (rows as mysql.ResultSetHeader).affectedRows, insertId: (rows as mysql.ResultSetHeader).insertId };
       }
    }
  };
}
