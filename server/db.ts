import { PrismaClient } from '@prisma/client';
import mysql from 'mysql2/promise';

export const prisma = new PrismaClient();

function readDbUrl(): string {
  const fromProcess = process.env.DATABASE_URL?.trim();
  if (fromProcess) return fromProcess;
  throw new Error('DATABASE_URL is not set');
}

async function ensureMysqlDatabaseExists(databaseUrl: string): Promise<void> {
  const url = new URL(databaseUrl);
  if (url.protocol !== 'mysql:') return;

  const dbName = url.pathname.replace(/^\//, '');
  if (!dbName) throw new Error('MySQL database name is missing in DATABASE_URL');

  const conn = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    multipleStatements: false,
  });

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  } finally {
    await conn.end();
  }
}

export async function initializeDatabase(): Promise<void> {
  const databaseUrl = readDbUrl();
  await ensureMysqlDatabaseExists(databaseUrl);
  await prisma.$connect();
}

