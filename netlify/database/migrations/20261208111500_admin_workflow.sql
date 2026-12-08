ALTER TABLE registrations DROP CONSTRAINT registrations_status_check;
ALTER TABLE registrations ADD CONSTRAINT registrations_status_check CHECK(status IN ('Awaiting','Pending','Confirmed','Rejected','Waitlisted','Duplicate','Offered'));
ALTER TABLE registrations ADD COLUMN duplicate_of uuid;
ALTER TABLE registrations ADD COLUMN is_test boolean NOT NULL DEFAULT false;
ALTER TABLE registrations ADD COLUMN offer_sent_at timestamptz;
ALTER TABLE registrations ADD COLUMN offer_email_status text NOT NULL DEFAULT 'Not sent';
CREATE INDEX registrations_email_lookup ON registrations(lower(email));
CREATE INDEX registrations_phone_lookup ON registrations(phone);

ALTER TABLE registrations ADD COLUMN duplicate_override boolean NOT NULL DEFAULT false;
UPDATE registrations SET expires_at=LEAST(expires_at,now()+interval '10 minutes') WHERE status='Awaiting';
