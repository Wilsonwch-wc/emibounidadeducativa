require('dotenv').config();
const mysql = require('mysql2');

// Fallbacks para producción si no existe .env
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'iasit25_adminsinai25';
const DB_PASSWORD = process.env.DB_PASSWORD || 'wchencsist25Cb';
const DB_NAME = process.env.DB_NAME || 'iasit25_unidadsinaimonte';
const DB_PORT = process.env.DB_PORT || 3306;

const pool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  port: DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool.promise(); 
