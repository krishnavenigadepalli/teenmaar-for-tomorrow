// Deploy as a web app, execute as Me, access Anyone. Set EMAIL_SHARED_SECRET in Script Properties.
function doPost(e) {
  const reply = obj => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  try {
    const b = JSON.parse(e.postData.contents);
    const expected = PropertiesService.getScriptProperties().getProperty('EMAIL_SHARED_SECRET');
    if (!expected || expected.length < 32 || b.secret !== expected) return reply({ok:false});
    if (typeof b.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) || /[\r\n,;]/.test(b.email) || typeof b.name !== 'string' || typeof b.reference !== 'string' || !/^[a-f0-9-]{36}$/i.test(b.reference)) return reply({ok:false});
    const price = b.price === undefined ? 499 : b.price; // compatibility with earlier deployment and testWebApp
    if (!Number.isInteger(price) || price < 1 || price > 100000) return reply({ok:false});
    if (MailApp.getRemainingDailyQuota() < 1) return reply({ok:false});
    if (b.kind === 'offer') {
      if (typeof b.link !== 'string' || !/^https:\/\/[^/]+\/#invite=[a-f0-9-]{36}\.[a-f0-9]{64}$/i.test(b.link)) return reply({ok:false});
      const expiry = new Date(b.expiresAt);
      if (!Number.isFinite(expiry.getTime())) return reply({ok:false});
      MailApp.sendEmail({to:b.email,subject:'Teenmaar for Tomorrow — payment invitation',body:'Hi '+b.name+',\n\nYou are invited to register for Teenmaar for Tomorrow! Open your private payment page before '+Utilities.formatDate(expiry,'Asia/Kolkata','dd MMM yyyy, hh:mm a')+' IST. Availability is checked when you open it.\n\n'+b.link+'\n\nFee: ₹'+price+'. Once the page opens successfully, you have 10 minutes to pay and check the payment completion box, then submit. Do not reply by email to confirm payment. A spot is confirmed only after our team verifies your payment. If time expires, do not pay again; contact 7386114234.\n\n19 December 2026 · Report by 4:00 PM · Starts at 4:30 PM\nNataraj Dance Studio, Sainikpuri, Hyderabad\nhttps://maps.app.goo.gl/aNRPS6qmKStw3Psh7?g_st=iw\nContact: 7386114234',name:'Teenmaar for Tomorrow'});
      return reply({ok:true});
    }
    MailApp.sendEmail({to:b.email,subject:'Teenmaar for Tomorrow — registration confirmed',body:'Hi '+b.name+',\n\nYour ₹'+price+' payment has been verified and your registration for Teenmaar for Tomorrow is confirmed!\n\nDate: 19 December 2026\nReporting time: 4:00 PM\nWorkshop starts: 4:30 PM\nVenue: Nataraj Dance Studio, Sainikpuri, Hyderabad\nGoogle Maps: https://maps.app.goo.gl/aNRPS6qmKStw3Psh7?g_st=iw\nRegistration reference: '+b.reference+'\n\nIf you need any help, contact 7386114234.\n\nThank you for supporting U&I Funding for Future.\nSee you on the dance floor!',name:'Teenmaar for Tomorrow'});
    return reply({ok:true});
  } catch (err) { return reply({ok:false}); }
}
