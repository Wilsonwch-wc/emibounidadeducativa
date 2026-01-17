// Configurar dotenv sin logs - silenciar temporalmente todos los métodos de consola
const originalLog = console.log;
const originalInfo = console.info;
const originalWarn = console.warn;
console.log = () => {};
console.info = () => {};
console.warn = () => {};
require('dotenv').config();
console.log = originalLog;
console.info = originalInfo;
console.warn = originalWarn;
const mysql = require('mysql2');

// Fallbacks para producción si no existe .env
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || 'root';
const DB_NAME = process.env.DB_NAME || 'unidad_educativa';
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
