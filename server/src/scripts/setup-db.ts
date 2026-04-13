import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import dotenv from 'dotenv';
const envPath = path.join(__dirname, '../../.env');
dotenv.config({ path: envPath });

const dbName = 'goldTradingsystem';
// Connect to MySQL server without a database to create the DB first
// We remove the database name from the URL string
const rootDbUrl = (process.env.DATABASE_URL || `mysql://root:@localhost:3306/${dbName}`).replace(`/${dbName}`, '');
const targetDbUrl = process.env.DATABASE_URL || `mysql://root:@localhost:3306/${dbName}`;

async function setup() {
  console.log('Starting MySQL database setup...');
  
  const rootClient = await mysql.createConnection(rootDbUrl);
  
  try {
    console.log('Connected to MySQL server.');
    
    try {
      await rootClient.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      console.log(`Database "${dbName}" created successfully or already exists.`);
    } catch (err: any) {
      throw err;
    }
  } catch (error) {
    console.error('Failed to create database. Please ensure XAMPP/MySQL is running.', error);
    process.exit(1);
  } finally {
    await rootClient.end();
  }

  // 2. Connect to the new database and apply the schema (with multiple statements supported)
  const dbClient = await mysql.createConnection({
    uri: targetDbUrl,
    multipleStatements: true
  });
  
  try {
    console.log(`Connected to "${dbName}" database.`);
    
    const schemaPath = path.join(__dirname, '../db/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Executing schema.sql...');
    await dbClient.query(schemaSql);
    
    console.log('Schema execution completed. Admin user has been seeded.');
    console.log('Database setup and seed finished successfully!');
    
  } catch (error) {
    console.error('Failed to execute schema:', error);
  } finally {
    await dbClient.end();
  }
}

setup();
