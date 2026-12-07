CREATE TABLE workshop_settings (id integer PRIMARY KEY CHECK(id=1), open boolean NOT NULL DEFAULT false);
INSERT INTO workshop_settings VALUES (1,false);
CREATE TABLE registrations (reference uuid PRIMARY KEY, name text NOT NULL, email text NOT NULL, phone text NOT NULL, minor boolean NOT NULL, guardian boolean NOT NULL, consent_at timestamptz NOT NULL DEFAULT now(), consent_version text NOT NULL DEFAULT 'v1', status text NOT NULL CHECK(status IN ('Awaiting','Pending','Confirmed','Rejected')), created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, submitted_at timestamptz, verified_at timestamptz, email_status text NOT NULL DEFAULT 'Not sent', token_hash text NOT NULL, CHECK (NOT minor OR guardian));
CREATE INDEX registrations_status ON registrations(status);
CREATE TABLE admin_sessions (token_hash text PRIMARY KEY, expires_at timestamptz NOT NULL);
CREATE TABLE login_attempts (ip_hash text PRIMARY KEY, attempts integer NOT NULL, expires_at timestamptz NOT NULL);
