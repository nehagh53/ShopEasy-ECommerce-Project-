// Usage: npm run seed            -> make sure schema + sample data + admin exist
//        npm run reset-db        -> delete the database file first, then recreate everything
const fs = require('fs');
const config = require('./config');

if (process.argv.includes('--reset')) {
  for (const suffix of ['', '-shm', '-wal']) {
    if (fs.existsSync(config.dbPath + suffix)) fs.unlinkSync(config.dbPath + suffix);
  }
  console.log('[seed] Old database removed');
}
require('./db');
console.log('[seed] Done');
