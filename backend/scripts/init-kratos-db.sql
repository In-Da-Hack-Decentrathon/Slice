-- Create a separate database for Kratos (runs once on first postgres start).
-- docker-entrypoint-initdb.d scripts run as superuser against the default DB.
CREATE DATABASE kratos OWNER decentraphon;
