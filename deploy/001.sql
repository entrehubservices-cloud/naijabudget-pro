BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS authoring;
CREATE SCHEMA IF NOT EXISTS published;
REVOKE ALL ON SCHEMA authoring,published FROM PUBLIC;
CREATE TABLE IF NOT EXISTS authoring.draft (
 id uuid PRIMARY KEY, digest text NOT NULL UNIQUE, body jsonb NOT NULL, created timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS authoring.audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, revision uuid REFERENCES authoring.draft,
 event jsonb NOT NULL, recorded timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS authoring.sessions (
 id uuid PRIMARY KEY, staff text NOT NULL, expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS authoring.otp (
 staff text PRIMARY KEY, counter bigint NOT NULL);
CREATE TABLE IF NOT EXISTS published.release (
 id uuid PRIMARY KEY, body jsonb NOT NULL, published timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS release_key ON published.release
 ((body->>'State'), (body->>'Year'), (body->>'Quarter'), (body->>'Stage'), lower(body->>'Project'),lower(body->>'Agency'));
GRANT USAGE ON SCHEMA published TO nb_reader, nb_staff;
GRANT SELECT ON published.release TO nb_reader;
GRANT INSERT ON published.release TO nb_staff;
GRANT USAGE ON SCHEMA authoring TO nb_staff;
GRANT SELECT,INSERT,UPDATE ON authoring.draft,authoring.otp TO nb_staff;
GRANT SELECT,INSERT,DELETE ON authoring.sessions TO nb_staff;
GRANT INSERT,SELECT ON authoring.audit TO nb_staff;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA authoring TO nb_staff;
COMMIT;
