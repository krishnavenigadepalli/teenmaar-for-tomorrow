ALTER TABLE registrations DROP CONSTRAINT registrations_status_check;
ALTER TABLE registrations ADD CONSTRAINT registrations_status_check CHECK(status IN ('Awaiting','Pending','Confirmed','Rejected','Waitlisted'));
UPDATE workshop_settings SET open=true WHERE id=1;
ALTER TABLE workshop_settings ALTER COLUMN open SET DEFAULT true;
