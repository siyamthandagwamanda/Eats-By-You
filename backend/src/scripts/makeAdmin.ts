// npm run make-admin -- admin@example.com "Name" "Surname" "a-strong-password"
import { pool } from '../config/pool';
import { runMigrations } from '../services/tableService';
import { createAdmin } from '../services/authService';

async function main() {
  const [email, name, surname, password] = process.argv.slice(2);

  if (!email || !name || !surname || !password || password.length < 8) {
    console.log('Usage: npm run make-admin -- <email> "<name>" "<surname>" "<password (8+ characters)>"');
    process.exit(1);
  }

  await runMigrations();
  await createAdmin(email, name, surname, password);
  console.log(`Admin ready: ${email}`);
  await pool.end();
}

main().catch(async (error) => {
  console.log('Could not create the admin:', error);
  await pool.end();
  process.exit(1);
});