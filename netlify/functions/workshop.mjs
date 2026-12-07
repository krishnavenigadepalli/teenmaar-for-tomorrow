import {getDatabase} from '@netlify/database';
import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const token=()=>randomBytes(32).toString('hex');
const response=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
const cookie=(v,max=28800)=>`admin_session=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${max}`;
const validUuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export default async function(req,context){
 try{
 const db=getDatabase(), pool=db.pool; const q=(s,p=[])=>pool.query(s,p); const url=new URL(req.url), action=url.searchParams.get('action');
 if(req.method!=='POST')return response({error:'POST required'},405);
 if(req.headers.get('origin')!==url.origin)return response({error:'Invalid origin'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return response({error:'JSON required'},415);
 const raw=await req.text();if(raw.length>12000)return response({error:'Request too large'},413); let b;try{b=JSON.parse(raw)}catch{return response({error:'Invalid JSON'},400)}if(!b||typeof b!=='object')return response({error:'Invalid request'},400);
 if(action==='reserve'){
 const name=typeof b.name==='string'?b.name.trim():'',email=typeof b.email==='string'?b.email.trim().toLowerCase():'',phone=typeof b.phone==='string'?b.phone.replace(/[\s-]/g,'').replace(/^\+91/,''):'';
 if(name.length<2||name.length>120||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||! /^[6-9]\d{9}$/.test(phone)||b.age!==true||b.fitness!==true||b.safety!==true||typeof b.minor!=='boolean'||(b.minor&&b.guardian!==true))return response({error:'Check your details and mandatory declarations.'},400);
 const c=await pool.connect();try{await c.query('BEGIN');const settings=await c.query('SELECT open FROM workshop_settings WHERE id=1 FOR UPDATE');if(!settings.rows[0]?.open){await c.query('ROLLBACK');return response({error:'Registrations are currently closed.'},409)}
 const count=await c.query("SELECT count(*)::int AS n FROM registrations WHERE status IN ('Pending','Confirmed') OR (status='Awaiting' AND expires_at>now())");if(count.rows[0].n>=60){await c.query('ROLLBACK');return response({error:'Registrations are currently full.'},409)}
 const id=randomUUID(), secret=token();await c.query("INSERT INTO registrations(reference,name,email,phone,minor,guardian,status,expires_at,token_hash) VALUES($1,$2,$3,$4,$5,$6,'Awaiting',now()+interval '15 minutes',$7)",[id,name,email,phone,b.minor,b.guardian===true,hash(secret)]);await c.query('COMMIT');return response({reference:id,secret});}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
 if(action==='submit'){
 if(!validUuid(b.reference)||typeof b.secret!=='string')return response({error:'Invalid registration'},400);
 const r=await q("UPDATE registrations SET status='Pending',submitted_at=now() WHERE reference=$1 AND token_hash=$2 AND status='Awaiting' AND expires_at>now() RETURNING reference",[b.reference,hash(b.secret)]);if(r.rowCount)return response({reference:b.reference});const existing=await q("SELECT status FROM registrations WHERE reference=$1 AND token_hash=$2",[b.reference,hash(b.secret)]);if(['Pending','Confirmed'].includes(existing.rows[0]?.status))return response({reference:b.reference});return response({error:'Reservation expired or invalid. If you paid, do not pay again; ask the organizer for help.'},409);
 }
 if(action==='login'){
 const password=process.env.ADMIN_PASSWORD;if(!password||password.length<16)return response({error:'Admin setup incomplete'},503);
 const ip=hash(context.ip||'unknown');const attempt=await q("INSERT INTO login_attempts VALUES($1,1,now()+interval '15 minutes') ON CONFLICT(ip_hash) DO UPDATE SET attempts=CASE WHEN login_attempts.expires_at<now() THEN 1 ELSE login_attempts.attempts+1 END,expires_at=CASE WHEN login_attempts.expires_at<now() THEN now()+interval '15 minutes' ELSE login_attempts.expires_at END RETURNING attempts",[ip]);if(attempt.rows[0].attempts>8)return response({error:'Too many attempts. Try again later.'},429);
 if(typeof b.password!=='string'||!timingSafeEqual(Buffer.from(hash(b.password)),Buffer.from(hash(password))))return response({error:'Invalid password'},401);
 const s=token();await q("INSERT INTO admin_sessions VALUES($1,now()+interval '8 hours')",[hash(s)]);await q('DELETE FROM login_attempts WHERE ip_hash=$1',[ip]);return response({ok:true},200,{'Set-Cookie':cookie(s)});
 }
 const session=req.headers.get('cookie')?.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!session||!(await q('SELECT 1 FROM admin_sessions WHERE token_hash=$1 AND expires_at>now()',[hash(session)])).rowCount)return response({error:'Sign in required'},401);
 if(action==='logout'){await q('DELETE FROM admin_sessions WHERE token_hash=$1',[hash(session)]);return response({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(action==='list'){const rows=await q("SELECT reference,name,email,phone,minor,guardian,consent_at,status,created_at,expires_at,submitted_at,verified_at,email_status FROM registrations ORDER BY created_at");return response({records:rows.rows,open:(await q('SELECT open FROM workshop_settings WHERE id=1')).rows[0].open})}
 if(action==='toggle'){if(typeof b.open!=='boolean')return response({error:'Invalid setting'},400);await q('UPDATE workshop_settings SET open=$1 WHERE id=1',[b.open]);return response({ok:true})}
 if(!validUuid(b.reference))return response({error:'Invalid reference'},400);
 if(action==='reject'){await q("UPDATE registrations SET status='Rejected' WHERE reference=$1 AND status IN ('Pending','Awaiting')",[b.reference]);return response({ok:true})}
 if(action==='approve'||action==='resend'){
 if(action==='approve'){if(b.verified!==true)return response({error:'Manual verification required'},400);const r=await q("UPDATE registrations SET status='Confirmed',verified_at=now() WHERE reference=$1 AND status='Pending' RETURNING reference",[b.reference]);if(!r.rowCount)return response({error:'Registration is not pending'},409)}
 const r=await q("UPDATE registrations SET email_status='Sending' WHERE reference=$1 AND status='Confirmed' AND email_status<>'Sending' RETURNING name,email,reference",[b.reference]);if(!r.rowCount)return response({error:'No eligible registration or email already sending'},409);const x=r.rows[0];let sent=false;
 try{if(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM){const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':action==='approve'?'confirm-'+x.reference:randomUUID()},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[x.email],subject:'Teenmaar for Tomorrow — registration confirmed',text:`Hi ${x.name},\nYour ₹499 payment has been verified and your registration is confirmed.\n19 December 2026\nNataraj Dance Studio, Sainikpuri, Hyderabad\nRegistration reference: ${x.reference}\nThank you for supporting U&I Funding for Future!`}),signal:AbortSignal.timeout(8000)});sent=result.ok}}catch{}await q('UPDATE registrations SET email_status=$2 WHERE reference=$1',[b.reference,sent?'Accepted by email provider':'Failed']);return response({ok:true,emailSent:sent});
 }
 return response({error:'Unknown action'},404);
 }catch(e){console.error('Workshop API failure',e?.code||e?.name);return response({error:'Service temporarily unavailable. Please try again.'},503)}
}
