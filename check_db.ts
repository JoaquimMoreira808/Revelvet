import { Database } from 'bun:sqlite';
const db = new Database('data.db');
console.log(db.query('SELECT id, name, slug, api_path FROM generic_calls').all());
