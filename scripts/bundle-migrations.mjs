// Bundle Kit's SQL for Metro without importing Node fs/crypto into the app.
import { writeFileSync } from 'node:fs';
import { readMigrationFiles } from 'drizzle-orm/migrator';

const migrations = readMigrationFiles({ migrationsFolder: 'drizzle' });
writeFileSync('drizzle/migrations.json', JSON.stringify(migrations, null, 2) + '\n');
