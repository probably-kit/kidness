import type { MigrationBuilder } from 'node-pg-migrate';

export function up(pgm: MigrationBuilder): void {
  // Keep the accepted values frozen in this migration. Later changes require a new migration.
  pgm.sql(`
    CREATE TABLE owner (
      id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      login text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE sessions (
      id_hash text PRIMARY KEY,
      owner_id smallint REFERENCES owner(id) ON DELETE CASCADE,
      csrf_token text NOT NULL,
      expires_at timestamptz NOT NULL
    );
    CREATE INDEX sessions_expiry ON sessions (expires_at);

    CREATE TABLE kittens (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80 AND char_length(name) <= 80),
      sex text NOT NULL CHECK (sex IN ('male', 'female')),
      colour text NOT NULL CHECK (colour IN ('black', 'blue', 'white')),
      birth_date date NOT NULL CHECK (
        birth_date BETWEEN DATE '0001-01-01' AND (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Helsinki')::date
      ),
      status text NOT NULL CHECK (status IN ('available', 'reserved', 'moved')),
      published boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX kittens_status_birth_date ON kittens (published, status, birth_date DESC, id);
    CREATE INDEX kittens_birth_date ON kittens (published, birth_date DESC, id);

    CREATE TABLE photos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      kitten_id uuid NOT NULL REFERENCES kittens(id) ON DELETE CASCADE,
      storage_key text NOT NULL UNIQUE,
      position integer NOT NULL CHECK (position >= 0),
      width integer NOT NULL CHECK (width > 0),
      height integer NOT NULL CHECK (height > 0),
      variants jsonb NOT NULL CHECK (
        CASE WHEN jsonb_typeof(variants) = 'array' THEN jsonb_array_length(variants) > 0 ELSE false END
      ),
      CONSTRAINT photos_kitten_position UNIQUE (kitten_id, position) DEFERRABLE INITIALLY IMMEDIATE
    );
  `);
}

export function down(pgm: MigrationBuilder): void {
  pgm.sql('DROP TABLE photos, kittens, sessions, owner;');
}
