import baseSchema from '@/drizzle/0000_malus_toefl_coach.sql?raw';
import learningEngineSchema from '@/drizzle/0001_learning_engine.sql?raw';

type MigrationFile = { name: string; sql: string };

const migrationFiles: MigrationFile[] = [
  { name: '0000_malus_toefl_coach.sql', sql: baseSchema },
  { name: '0001_learning_engine.sql', sql: learningEngineSchema },
];

const statementBreakpoint = /\s*-->\s*statement-breakpoint\s*/g;
const createTablePattern = /^CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+["`[]?([A-Za-z_][A-Za-z0-9_]*)/i;
const createIndexPattern = /^CREATE\s+(?:UNIQUE\s+)?INDEX\s+IF\s+NOT\s+EXISTS\s+["`[]?([A-Za-z_][A-Za-z0-9_]*)/i;
const addColumnPattern = /^ALTER\s+TABLE\s+["`[]?([A-Za-z_][A-Za-z0-9_]*)["`\]]?\s+ADD\s+COLUMN\s+["`[]?([A-Za-z_][A-Za-z0-9_]*)/i;

export const migrationStatements = migrationFiles.flatMap((file) => file.sql
  .split(statementBreakpoint)
  .map((statement) => statement.trim())
  .filter(Boolean)
  .map((statement) => ({ file: file.name, sql: statement })));

export const schemaInventory = {
  files: migrationFiles.map((file) => file.name),
  tables: migrationStatements.flatMap((statement) => statement.sql.match(createTablePattern)?.[1] ?? []),
  indexes: migrationStatements.flatMap((statement) => statement.sql.match(createIndexPattern)?.[1] ?? []),
};

export class SchemaInitializationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SchemaInitializationError';
  }
}

let schemaPromise: Promise<void> | null = null;

function quoteIdentifier(identifier: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(identifier)) throw new SchemaInitializationError('Schema not initialised: a committed migration contains an invalid identifier.');
  return `"${identifier}"`;
}

async function columnExists(database: D1Database, table: string, column: string): Promise<boolean> {
  const result = await database.prepare(`PRAGMA table_info(${quoteIdentifier(table)})`).all<{ name: string }>();
  return result.results.some((item) => item.name === column);
}

function isDuplicateColumnError(error: unknown): boolean {
  return error instanceof Error && /duplicate column name/i.test(error.message);
}

async function applyStatement(database: D1Database, sql: string): Promise<void> {
  // D1 owns runtime PRAGMA policy, and its client API does not support every
  // PRAGMA accepted by local SQLite. They are not part of the application schema.
  if (/^PRAGMA\b/i.test(sql)) return;
  const addColumn = sql.match(addColumnPattern);
  if (addColumn && await columnExists(database, addColumn[1], addColumn[2])) return;
  try {
    await database.prepare(sql).run();
  } catch (error) {
    // Concurrent isolates can both observe a missing column before one adds it.
    if (addColumn && isDuplicateColumnError(error)) return;
    throw error;
  }
}

async function initialiseSchema(database: D1Database): Promise<void> {
  for (const statement of migrationStatements) {
    try {
      await applyStatement(database, statement.sql);
    } catch (error) {
      throw new SchemaInitializationError(
        `Schema not initialised: failed to apply "${statement.file}" from drizzle/. Check the D1 binding and committed migration.`,
        { cause: error },
      );
    }
  }

  let existing: D1Result<{ name: string }>;
  try {
    existing = await database.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all<{ name: string }>();
  } catch (error) {
    throw new SchemaInitializationError(
      'Schema not initialised: D1 could not verify the committed drizzle migrations.',
      { cause: error },
    );
  }
  const existingNames = new Set(existing.results.map((item) => item.name));
  const missing = schemaInventory.tables.find((table) => !existingNames.has(table));
  if (missing) throw new SchemaInitializationError(`Schema not initialised: table "${missing}" missing after applying drizzle/*.sql.`);
}

/** Applies the committed migrations once per Worker isolate, then verifies every declared table. */
export function ensureSchema(database: D1Database): Promise<void> {
  schemaPromise ??= initialiseSchema(database);
  return schemaPromise;
}
