CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE auth.users (
    id           uuid PRIMARY KEY,
    provider     text NOT NULL CHECK (provider IN ('github', 'google')),
    subject      text NOT NULL,
    display_name text NOT NULL,
    avatar_url   text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (provider, subject)
);
