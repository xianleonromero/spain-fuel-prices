CREATE TABLE provinces (
  id text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE municipalities (
  id text PRIMARY KEY,
  province_id text NOT NULL REFERENCES provinces (id),
  name text NOT NULL
);

CREATE TABLE stations (
  id text PRIMARY KEY,                -- IDEESS
  brand text NOT NULL,                -- Rótulo
  address text NOT NULL,
  locality text,
  postal_code text,
  municipality_id text NOT NULL REFERENCES municipalities (id),
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  opening_hours text,
  updated_at timestamptz NOT NULL
);

CREATE INDEX stations_municipality_idx ON stations (municipality_id);

CREATE TABLE current_prices (
  station_id text NOT NULL REFERENCES stations (id),
  fuel text NOT NULL CHECK (fuel IN ('gasoleo-a', 'gasolina-95', 'gasolina-98', 'gasoleo-premium')),
  price numeric(5, 3) NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (station_id, fuel)
);

CREATE INDEX current_prices_fuel_price_idx ON current_prices (fuel, price);

CREATE TABLE price_history (
  station_id text NOT NULL REFERENCES stations (id),
  fuel text NOT NULL,
  price numeric(5, 3) NOT NULL,
  valid_from date NOT NULL,
  PRIMARY KEY (station_id, fuel, valid_from)
);

CREATE TABLE ingest_runs (
  id serial PRIMARY KEY,
  started_at timestamptz NOT NULL,
  finished_at timestamptz,
  stations integer,
  changes integer,
  status text NOT NULL,
  error text
);