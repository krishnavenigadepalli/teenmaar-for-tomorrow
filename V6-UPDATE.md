# V5 → V6 admin and payment workflow
1. Close public registrations and export CSV. Reconcile active payments before deploying (existing active holds are shortened to at most 10 minutes by the migration).
2. Replace the existing Apps Script Code.gs and redeploy the SAME web app as a new version. No Gmail inbox access, trigger, or QR attachment is needed. Keep existing secret and URL. Do not issue offers until the new site is deployed.
3. Upload the files in the update ZIP to the existing repo, keeping earlier migrations. Commit and push. Check successful Netlify deploy and new migration. No environment variables change.
4. Test admin add record (test checked by default), add duplicate, restore distinct participant, offer to waitlisted/rejected/expired record, and email link. Test payment checkbox, expiry, reload, and approve/reject. Use controlled addresses and no real funds for tests; delete test records before opening.

## Behavior
- New reservations and opened offers hold a place for 10 minutes, using a server-enforced deadline. Pending and confirmed records count toward 50; expired attempts, unopened offers, duplicates and waitlisted records do not. A pending payment is not confirmation. QR is static, so late payments can still be made outside the page; reconcile manually. Record payment claim can move an expired attempt to Pending if capacity permits. Do not issue a new offer if an earlier payment may have occurred.
- Offer emails contain only the private payment page link, valid for 24 hours to start, subject to capacity. Admin can choose any eligible record, no FIFO restriction. Re-offering replaces prior link; active windows, pending and confirmed records are protected. Real manual invitees must accept declarations before payment. Duplicate restoration is an explicit admin decision that the record represents a separate participant.
- Exact normalized email or phone matches on new records are captured as Duplicate (not allocated). Existing historical records are preserved; review matches and mark duplicates manually, especially paid records. Shared contact details can be legitimate; restore distinct participants only after review. Duplicate marking/deletion does not refund payments.
- Test records are labeled but count toward capacity when pending or holding a slot; test emails are real. Admin's synthetic pending test is not evidence of payment/consent.
- Existing price remains; new offers use current configured price; renewal of unopened offer keeps the quoted price. New registrations keep their reserved fee.

Syntax checks passed; live PostgreSQL migration, browser and email tests have not been run here.
