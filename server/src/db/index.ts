import mysql from 'mysql2/promise';
import crypto from 'crypto';
import { config } from '../config/index.js';

const ENCRYPTION_KEY = Buffer.from(config.jwt.secret.padEnd(32, '0').slice(0, 32));
const IV_LENGTH = 16;

export const pool = mysql.createPool({
  uri: config.database.url,
  decimalNumbers: true
});

export async function query(text: string, params?: any[]) {
  // Convert Postgres $X placeholders to MySQL ? placeholders
  let mysqlParams: any[] = [];
  let mysqlText = text;

  if (text.includes('$1')) {
    mysqlText = text.replace(/\$(\d+)/g, (match, indexStr) => {
      const origIndex = parseInt(indexStr) - 1;
      if (params && params.length > origIndex) {
        mysqlParams.push(params[origIndex]);
      }
      return '?';
    });
  } else {
    mysqlParams = params || [];
  }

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
       let mysqlParams: any[] = [];
       let mysqlText = text;

       if (text.includes('$1')) {
         mysqlText = text.replace(/\$(\d+)/g, (match, indexStr) => {
           const origIndex = parseInt(indexStr) - 1;
           if (params && params.length > origIndex) {
             mysqlParams.push(params[origIndex]);
           }
           return '?';
         });
       } else {
         mysqlParams = (params as any[]) || [];
       }
       const [rows] = await connection.execute(mysqlText, mysqlParams);
       if (Array.isArray(rows)) {
         return { rows, rowCount: rows.length };
       } else {
         return { rows: [], rowCount: (rows as mysql.ResultSetHeader).affectedRows, insertId: (rows as mysql.ResultSetHeader).insertId };
       }
    }
  };
}

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export function decrypt(text: string): string {
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift()!, 'hex');
  const encryptedText = Buffer.from(textParts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
