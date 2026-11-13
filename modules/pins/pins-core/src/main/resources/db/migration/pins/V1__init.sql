CREATE SCHEMA IF NOT EXISTS pins;

CREATE TABLE pins.projects (
    id             uuid PRIMARY KEY,
    owner_id       uuid NOT NULL,           -- the sub claim of the JWT; no foreign key, another module owns users
    name           text NOT NULL,
    description    text,
    cloned_from_id uuid REFERENCES pins.projects (id) ON DELETE SET NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX projects_owner_idx ON pins.projects (owner_id, updated_at DESC);

-- A project is a forest: a pin has at most one parent and any number of children.
CREATE TABLE pins.pins (
    id            uuid PRIMARY KEY,
    project_id    uuid NOT NULL REFERENCES pins.projects (id) ON DELETE CASCADE,
    parent_pin_id uuid,
    transport     text CHECK (transport IN ('PLANE', 'TRAIN', 'CAR', 'BUS')),
    place_name    text NOT NULL,            -- the place is a snapshot sent by the client; no external place id
    country_code  char(2) NOT NULL,
    lat           double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon           double precision NOT NULL CHECK (lon BETWEEN -180 AND 180),
    created_at    timestamptz NOT NULL DEFAULT now(),  -- order of siblings
    UNIQUE (project_id, id),
    -- the parent is in the same project; deleting a pin deletes its subtree
    FOREIGN KEY (project_id, parent_pin_id) REFERENCES pins.pins (project_id, id) ON DELETE CASCADE,
    -- a pin that has a parent has a transport mode, a root has none
    CHECK ((parent_pin_id IS NULL) = (transport IS NULL)),
    CHECK (parent_pin_id <> id)
);

CREATE INDEX pins_project_idx ON pins.pins (project_id, created_at);

CREATE TABLE pins.share_links (
    token      text PRIMARY KEY,            -- random, at least 128 bits
    project_id uuid NOT NULL REFERENCES pins.projects (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz
);

-- one active link per project
CREATE UNIQUE INDEX share_links_one_active_idx ON pins.share_links (project_id) WHERE revoked_at IS NULL;
