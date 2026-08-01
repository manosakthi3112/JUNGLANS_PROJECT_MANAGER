declare module 'sql.js' {
  export type SqlValue = number | string | Uint8Array | null;
  export interface Statement {
    bind(values: SqlValue[]): boolean;
    step(): boolean;
    getAsObject(): Record<string, SqlValue>;
    free(): void;
  }
  export interface Database {
    run(sql: string, params?: SqlValue[]): void;
    exec(sql: string): void;
    prepare(sql: string): Statement;
    export(): Uint8Array;
    close(): void;
  }
  export default function initSqlJs(config?: Record<string, unknown>): Promise<{
    Database: new (data?: Uint8Array | Buffer) => Database;
  }>;
}
