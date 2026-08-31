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

export const schemaSentinel = {
  table: 'rate_limits',
  query: "SELECT 1 AS ready FROM sqlite_schema WHERE type = 'table' AND name = ? LIMIT 1",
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

function isDuplicateColumnError(error: unknown): boolean {
  return error instanceof Error && /duplicate column name/i.test(error.message);
}

async function schemaIsPresent(database: D1Database): Promise<boolean> {
  try {
    return Boolean(await database.prepare(schemaSentinel.query).bind(schemaSentinel.table).first<{ ready: number }>());
  } catch (error) {
    throw new SchemaInitializationError('Schema not initialised: D1 could not read the schema sentinel.', { cause: error });
  }
}

async function initialiseSchema(database: D1Database): Promise<void> {
  if (await schemaIsPresent(database)) return;

  const addColumns = migrationStatements.flatMap((statement) => {
    const match = statement.sql.match(addColumnPattern);
    return match ? [{ table: match[1], column: match[2] }] : [];
  });
  let columnChecks: Array<D1Result<{ name: string }>>;
  try {
    columnChecks = await database.batch(addColumns.map(({ table }) =>
      database.prepare(`PRAGMA table_info(${quoteIdentifier(table)})`),
    )) as Array<D1Result<{ name: string }>>;
  } catch (error) {
    throw new SchemaInitializationError('Schema not initialised: D1 could not inspect existing migration columns.', { cause: error });
  }

  const existingColumns = new Set(addColumns.flatMap(({ table }, index) =>
    columnChecks[index].results.map((item) => `${table}.${item.name}`),
  ));
  const statementsToApply = migrationStatements.filter((statement) => {
    // D1 owns runtime PRAGMA policy, and its client API does not support every
    // PRAGMA accepted by local SQLite. They are not part of the application schema.
    if (/^PRAGMA/i.test(statement.sql)) return false;
    const addColumn = statement.sql.match(addColumnPattern);
    return !addColumn || !existingColumns.has(`${addColumn[1]}.${addColumn[2]}`);
  });

  try {
    await database.batch(statementsToApply.map((statement) => database.prepare(statement.sql)));
  } catch (error) {
    // Concurrent cold isolates can both miss the sentinel before one applies
    // the complete batch. Accept the loser only after the winner's sentinel exists.
    if (isDuplicateColumnError(error) && await schemaIsPresent(database)) return;
    throw new SchemaInitializationError(
      'Schema not initialised: failed to apply the committed drizzle migrations. Check the D1 binding and committed migration.',
      { cause: error },
    );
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

/** Returns after one sentinel read, or batches migrations and verifies tables when absent. */
export function ensureSchema(database: D1Database): Promise<void> {
  schemaPromise ??= initialiseSchema(database);
  return schemaPromise;
}
