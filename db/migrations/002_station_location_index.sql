-- The nearby search filters stations by a latitude/longitude rectangle.
CREATE INDEX stations_location_idx ON stations (latitude, longitude);