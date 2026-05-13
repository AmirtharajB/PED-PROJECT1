import sql from 'mssql';
import dotenv from 'dotenv';
dotenv.config();

const useWindowsAuth = process.env.DB_WINDOWS_AUTH === 'true';

const config: sql.config = {
  server: process.env.DB_SERVER || 'localhost',
  port: parseInt(process.env.DB_PORT || '1433'),
  database: process.env.DB_NAME || 'PEDProject',

  ...(useWindowsAuth
    ? {
        authentication: {
          type: 'ntlm',
          options: {
            domain: process.env.DB_DOMAIN || '',
            userName: process.env.DB_USER || '',
            password: process.env.DB_PASSWORD || '',
          },
        },
      }
    : {
        user: process.env.DB_USER || 'sa',
        password: process.env.DB_PASSWORD || '',
      }),

  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool: sql.ConnectionPool | null = null;

export const getPool = async (): Promise<sql.ConnectionPool> => {
  if (!pool) {
    try {
      pool = await new sql.ConnectionPool(config).connect();
      console.log(`✅ Connected to SQL Server → ${config.server}:${config.port}/${config.database}`);
    } catch (err: any) {
      console.error('❌ DB Connection failed!');
      console.error(`   Server : ${config.server}:${config.port}`);
      console.error(`   DB     : ${config.database}`);
      console.error(`   Auth   : ${useWindowsAuth ? 'Windows Auth' : 'SQL Auth (user: ' + process.env.DB_USER + ')'}`);
      console.error(`   Error  : ${err.message}`);
      console.error('\n📋 Checklist:');
      console.error('   1. SQL Server service is running');
      console.error('   2. TCP/IP enabled on port 1433 in SQL Server Configuration Manager');
      console.error('   3. For Express: set DB_SERVER=localhost\\SQLEXPRESS in .env');
      console.error('   4. sa account is enabled with correct password');
      throw err;
    }
  }
  return pool;
};

export default sql;
