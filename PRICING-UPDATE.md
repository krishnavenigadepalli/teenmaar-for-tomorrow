# Dynamic workshop pricing — V4

1. Keep registrations closed during the update to avoid old payment pages being used. Upload changed files to existing GitHub repository, preserving paths. Keep all previous migrations.
2. Replace Apps Script Code.gs with email-setup/Code.gs, save and deploy a new version of the existing web app. Existing URL and secrets stay the same. Deploy the script before the website; old requests without a price still use ₹499.
3. Commit and push; verify Netlify runs the new migration and deploys. No new environment variables.
4. Sign into /admin.html. Set Workshop pricing and save. Default ₹499. Existing rows backfilled ₹499. New reservations lock the current fee; waitlisted users owe nothing until offered a slot, at which point the current fee is locked. Price changes do not affect existing payment reservations, pending or confirmed records.
5. Test new registration at a different price, then change it again before approving; check payment amount, admin row, CSV and email all show the locked price. Test waitlist invitation too. Restore desired price, remove tests and reopen registrations. Do not pay during tests; QR is real. Verify QR permits arbitrary amounts in UPI app before opening.

Checks performed: JavaScript syntax only; live database migration, browser flow and Gmail delivery not tested here. Existing schema and deployment assumed unchanged. Export CSV backup before deploying. Old browser tabs should be refreshed.
