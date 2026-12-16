'use strict';
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { Pool } = require('pg');

const DB = process.env.DATABASE_URL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(DB || '');
const pool = new Pool({ connectionString: DB, ssl: local ? false : { rejectUnauthorized: false }, max: 5 });
pool.on('error', e => console.error('Database error', e.message));
const q = (sql, args) => pool.query(sql, args);

// Ward name -> polling unit names; position in the list + 1 is the unit number.
const WARDS = {"Shaba": ["Gombe Road / ABG Centre", "Nupe Road I / Ibadan Street", "Nupe Road II / Shahen Hospital", "Nupe Road III / Scholarship Board Premises", "Ibadan Street / J.11 Ibrahim Taiwo Road", "Ibrahim Taiwo Road I / B.15 Ibrahim Taiwo Road", "I/Taiwo Rd II / People's Bank Branch Office", "I/Taiwo Rd III / Board of Internal Revenue Office", "Ibadan Street / Ahmadu Bello Way", "Kabba Road I / D.2 Kabba Road", "Kabba Road II / Emma Clinic", "Kano / Ahmadu Bello Way", "Kano / Ibadan Street / E.1 Ibadan Street", "Kano Road Extension / Kano Road End", "Bida Road I / E.10 Kano Road", "Bida Road II / EE 10 Bida Road", "Abeokuta Street I / E.11 Bida Road", "Abeokuta Road II / EE 13 Bida Road", "Jos Road I / G.2 Jos Road", "Jos Road II / FF 12 Jos Road", "Jos Road III / Jos Road End", "Argungu Road I / U.2 Ibadan / Argungu Road", "Argungu Road II / Argungu Road Extension", "Katsina Road I / Pilgrim Welfare Board", "Katsina Road II / A.A. 11 Abeokuta Street", "Katsina Road III / Katsina / Ibadan Street", "Katsina / Ahmadu Bello / L.8 Ahmadu Bello Way", "Katsina Road III", "Gombe Rd / Kantin Kwari Gate", "Ahmadu Bello Way / Lafiya Clinic", "BB 1 Abeokuta / Nupe Road", "New Bida Road / Wema Bank", "Yakubu Gowon Way / Post Office", "J1 Ahmadu Bello Way", "Ibrahim Taiwo Road / 2nd ECWA Church", "Kano Rd Ext. / First African Church", "Katsina Road Beside Adeyemo College", "Argungu Rd III / Argungu Close", "Ahmadu Bello Way / K10 Jos Rd", "Yakubu Gowon Way / Obasanjo House", "Jinya Close / Kanta Rd.", "Bida Rd III / RF 16 Bida Road End", "Katsina Rd / AM Yola Filling Station", "G 1 Ibadan Street by Jos Road", "DD Abeokuta / Kabba Rd"], "Gaji": ["Adamawa Road I / Y.3 Adamawa Road", "Adamawa Road II / L.T 10 Road", "Zaria Road I / No.12 Zaria Road", "Zaria Road II / W.W.6 Zaria Road", "Gumel Road I / T.T. 20 Gumel Road", "Gumel Road II / W.W. 15 Gumel Road", "Ibadan St. / Zakari Isa Clinic", "A.Z. 33 Daura / Maiduguri Road", "Daura Road I / A.O. 18 Daura Road", "Damaturu Road / Bright Int. Sch. Damaturu", "A.Z. 15 Bakori / Prime Hospital", "L.E.A. Maiduguri Road I", "L.E.A. Maiduguri Road II", "Oyo Road / No 19 Oyo Road", "Oshogbo / Lagos Street", "Forcados Road N.E. 9", "Abubakar Kigo / L.Govt. Secretariat", "Abubakar Kigo II / Council Chamber", "Abubakar Kigo III / Rehabilitation Board Gate", "One Nigeria Hotel / N.C 15 Muri Road", "Oshogbo / Abubakar Kigo Road", "Keffi Road / Lagos Street", "L.E.A. Lagos Street I", "L.E.A. Lagos Street II", "L.E.A. Muri Road I", "L.E.A. Muri Road II", "Jama'a / Junction Road", "Arochukwu / Ibibio Road / No. 15 Forcados Road", "Abubakar Kigo / L.E.A. Constitution Road", "Abubakar Kigo / G.D.S.S.", "Ibadan St. / Zakari Isa Clinic II", "Ibibio Road / No. 15 Forcados Road", "Zaria Rd / MDG Water Tank", "Zaria Rd II / No 2 Zaria Rd", "Damaturu Rd / Gen. Pump by LGA Maiduguri Rd", "Abubakar Kigo Rd New Ext / AM3 Sam Nwosu Close", "Abubakar Kigo Rd New Ext / AM 3 Sam Nwosu Close II", "Aminu Close Kigo Ext. Gen Borehole Pump", "No. 2/3 Luchia Line by Abubakar Kigo Rd / New Ext.", "BJ Onu Street by Fine View Kigo New Ext.", "Kigo Rd New Ext. / No 26 Makarfi Rd", "Sea Breeze", "Abubakar Kigo New Ext / No2 AK20 Makarfi Street", "LEA Maiduguri Rd", "LEA Abubakar New Ext / Constitution Road", "Lokoja Rd / NN14 Lokoja Rd.", "VV Nassarawa Rd / Lagos Str.", "Muri Road / Lagos Street (GSS Doka)"], "Unguwan Liman": ["L.E.A. Katsina Road", "Benue Road / U.12 Benue Road", "Benue Road II / A.J. 50 Benue Road", "Zaria Road I / A.J. 32 Zaria Road", "Zaria Road II / A.J. 15 Zaria Road", "Yoruba Road I / T.Z. Yoruba Road", "Yoruba Road II / A.K. 24 Yoruba Road", "Wushishi Road I / LL.12 Wushishi Road", "Wushishi Road II / A.K. 35 Wushishi Road", "Wushishi Road III / A.L. 29 Wushishi Road", "Scala Cinema", "Danmusa Road I / T.Z. 203 Dan Musa Road", "Danmusa Road II / C.35 Dan Musa Road", "Danmusa Road / 115 Oriakpta N/Extension", "Abuja Road I / A.L. 5 Abuja Road", "Radar Cinema Gate I", "Kazaure Road / A.M. Kazaure Road", "Bungudu Road / Kajola Bread Office", "Radar Cinema II / 2nd Gate", "Sardauna Crescent / Railway Crossing Gate", "Sardauna Crescent / Children Welfare Office", "Damask Road / B.28 Sardauna Crescent", "Ogori Road / B.87 Ruma Road", "Dange Road / BZ 79 Dange Road", "Offa Road / B.27 Offa Road", "Runka Road / Prince College", "Ruma Road II / B.9 Ruma Road", "Ruma Road III / 33/34 Oriakpta Mech.", "Runka Road II", "L.E.A. Katsina Road (II)", "Katsina Rd / Ali Scopion House", "KK 1 and 2 Zaria Rd / Lagos Street", "Fesojayi Bread Wushishi Road Rd", "Dan Musa Rd / Danbala Doddo House", "C40/41 Danmusa Gunduru Garage", "B2270 Alhaji Shehukano House", "BZ 123 Kazaure Road Adjacent Coco House", "BZ 17 Sardauna Crescent / Gidan Sarkin Nupawa", "A7 Junction Rd / Sardauna Crescent", "BZ Damask Rd Opp. Standard Foundation", "AH40 Katsina Rd / Bayajjida Street"], "Maiburji": ["Katsina Road I / KSTA Bus Stop", "Katsina Road II / AG 11 Katsina Road", "Gwandu Road I / T.1 Gwandu Road", "Gwandu Road II / No. 18 Gwandu Road", "Jos Road I / No. 9 Jos Road", "Jos Road II / No.19 Jos Road / Lagos Street", "Jos Road III / No.20 Jos Road / Lagos Street", "Jos Road IV / 005 Bayajida Street / Jos Road", "Jos Road V / AF 1 Bayajida Street / Jos Road", "Kontagora Road I / Q 19 Kontagora / A/Bello", "Kontagora Road II / EA 2 Kontagora / A/Bello", "Kano Road I / Kano Road / A/Bello Way Junction", "Kano Road II / Kano / Hadejia No. 1", "Kano Road / Kabala Bus Stop", "Lagos Street / AB 11 Lagos Street", "Kaduna Road / AB 11 Bayajida by Kaduna Road", "Lagos Street by Gombe Road", "Ibrahim Taiwo / T.Wada Bus Stop", "Bayajida Road I / 001 Bayajida by Kano Road", "Bayajida Road II / AG/11 Katsina Road / Magaji", "Warri Street I / 007 Warri Street", "Warri Street II / AX 7 Warri Street", "Benin Street I / AT 7 Benin Street", "Benin Street II / AU 10 Kano Road", "Calabar Street / AW Calabar Street", "LEA Shehu Abdullahi", "Ogbomosho West / 30 Ogbomosho Road", "Central Market / Federal Inland Rev. Office", "Magadishu Arewa / KSMC Gate", "Kontagora Rd. I / Ahmadu Bello", "AL 13 Katsina Rd by Lagos Street", "R15 Jos Road", "AF7 Jos Road", "Kano Road / AC1 Kano Road", "AM 16 Ibrahim Taiwo Road", "AC 2 Kaduna Road by Lagos Street", "Gombe Road / by Hadejia Rd", "Warri Str. PHC Centre", "Benin Street III / AR16 Benin Street", "Calabar Street / AU 19 Calabar Str.", "Ogbomosho Rd AX 12 Ogbomosho Rd", "Magadishu KAEDCO Gate"], "Kabala Costain / Doki": ["Bima Road / Cabs Hostel", "Ilorin Road / ABUTH Gate", "Kaduna Recreation Club", "GGDSS / Tafawa Balewa", "Ribadu Crescent / NPHC", "Marafa Estate / Managers Office", "Independence Way / GGSS Gate", "L.E.A. Sabon Gari", "Police Inspectors Mess", "Kabala Mounted Troop", "Swimming Pool Road / Police College Gate", "Hassan Usman Park", "Ung. Dagau Maianguwa", "Ung. Inuwa Wanzami / KG Inuwa Wanzami", "Dandali Kabala / KG Goggo", "K/G Sarkin Kabala Doki", "Kabala Wambebe / KG Hajiya Zara", "Unguwar Sala / Near Barber Shop", "L.E.A. Ja'afaru Estate", "L.E.A. Ja'afaru Estate II", "L.E.A. Kabala Costain I", "L.E.A. Kabala Costain II", "Ja'afaru Estate by Managers Office", "KASUPDA Quarters / KASUPDA Workshop", "Kabala Guest Inn", "Kabla Mai Kosai I By Airforce House", "Kabla Mai Kosai II By Airforce House", "Ung. / Anti / KG Hajiya Umma", "Ung/Liman by Lungun Liman", "KG Magajin Aska", "Kabala Ladi / KG Nasiru Bama", "Mai Unguwa Area / KG Iliyasu Latsi", "Behind Orem Sons House", "KG Mai Unguwa House", "Swimming Pool / Police College", "Gamji Gate", "NITEL Building", "Prison Tower", "Baure Rd. Costain Qtrs.", "Block P3 Kabala Costain", "Halima Close Shooting Range", "Doctors Qtrs.", "GGSS Gate 2", "Block B Upper Barracks", "Block A Upper Barrack", "Horse Stable", "Swimming Pool / Police Gate", "Rimi Rd Shirinya Rd", "Block P3 Kabala Costain", "Muhd Yusuf / Gracet Intl. School", "Yahaya Hamza Street", "Shooting Range", "Kabala Doki / Iyau Charanchi Street", "Goni Close by River", "Gidan Alhaji Haruna Bammalli Sarkin Kudu", "Bakori / Gidan Dan Sokoto", "Gidan Sarkin Kudu", "Gidan Dan Sokoto", "Kamfanin Kobo Wushishi", "Kadanya Rd", "Madachi South", "Rimi Rd Shirinya Rd"], "Gabasawa": ["Accra Crescent / G/Durumi", "Lome Street / Islamiya School", "Kakaki Road / Appolo Hotel", "Fed. H/Estate I / Authority Office", "Fulani Road I / K/G D.O", "Fulani Close I / KG Sule Gunda", "Fulani Close II / B/Kingsway", "Fulani Road II / K.G. Ganda", "Kinshasha / Song Road Junction", "Song Road / Rimi Ext. Junction", "Etsu / Ohinoyi Road Junction", "Jama'a Road / K.Gidan Tunzuri", "Jaji Road / K.Gidan Alh. Hussaini", "B/Gwari Road / K.Gidan Alh. Abdulmumini", "B/Yero Road / K.Gidan Mama Bose", "Ramat Road / Daro Chemist", "Sadau Usman I / K/G Maigoro Katsina", "Sadau Usman II / Old Market", "Sadau Usman III", "Accra Road / Luwanu Junction", "K.D.S.G. Housing Estate / Behind K.S.W.B.", "L.E.A. Unguwar Rimi I", "L.E.A. Unguwar Rimi II", "L.E.A. Unguwar Rimi III", "District Head Office", "L.E.A. Unguwan Rimi Lowcost I", "L.E.A. Unguwan Rimi Lowcost II", "Luwanu Road Madarasatu", "Ung. Isa Chori II / KG Yahaya", "Ung. Chori II / K.G. Mai Unguwa", "L.E.A. U/Kudu I", "L.E.A. U/Kudu II", "Mai Chori III / KG Nathaniel", "Ung. Dodo Achi I / K.G Maidogo U/Kudu", "Ung. Dodo Achi II / K.G Maidogo U/Kudu", "Ung. Mairiga I / KG Mairiga", "Ung. Mairiga II / KG Mairiga", "Ung. Nock / KG Mai Unguwa", "Queen Amina / Gwari Crescent / Kagara Close", "Degel I & II / Rimi College Admin Block", "Gobarau / Camp Road Junction", "Federal Housing Estate", "Accra / Monrovia Rd", "Ramat Rd / Conakry Crescent", "No. 1 Monrovia Str. / Bamako T-Junction", "Abidjan Str. / Younde / Emir Rd", "Wada Usman Street", "Shehu Laminu Rd / Kampa Massalaci", "Rimi Road Junction", "Belel Close", "Etsu / Bichi Rd Junction", "Etsu Ohinoyi Junction", "Katsina Rd Mangoron Yankalanda", "No 2B Lawal Musa / Nagwamatse Rd", "NITR Main Gate", "No.83 Ramat Rd / Ishaku Gwamna Close Junction", "Shehu Laminu Avenue", "School Rd Unguwan Rimi", "Behind Zamani Plaza", "Shehu Laminu Rd / Accra Road", "Gidan Obasanjo Bissau Str. Lowcost", "Mends Specialist Hospital", "Charles Bonnet, Ung. Muchia", "G.S.S. Ung. Rimi", "G.S.S. Ung. Rimi", "Veterinary Clinic Ung. Rimi", "LEA Ung. Rimi Lowcost", "Kubaka / Ja Abdulkadir Rd", "LEA Ung. Kudu", "LEA Ung. Kudu", "Channel II", "Ja Abdulkadir / Buzu Shop", "Queen Amina Road", "NEPA Close", "Degel II / Gobarau Rd"], "Unguwan Sarki": ["WAFF Road / NIDB", "Sokoto Road / NAF Headquarters", "W/Board HQTRS / Alimi Railway Property", "Alimi / Independence", "Alkali Road Yakubu Avenue", "Alkali / Galadima / Opp. Brig. Remawa's House", "Hamdala S/Pool", "Kwato Road / After Roundabout", "Sultan Road / Jabi Road Junction", "F.T.C. Gate", "Capital School Gate, Isa Kaita", "Inuwa Wada / Gwabe Road", "Fascom Office Gate", "Katuru Road I / School of Home Economics", "Katuru Road / Yobe State Guest House", "L.E.A. Sultan Bello I", "L.E.A. Sultan Bello II", "Dawaki / Katuru Rd / Dawaki Kanagara Junction", "Unguwar Moh'd King", "G.D.S.S. U/Sarki I", "G.D.S.S. U/Sarki II", "Kankia / Dawaki I / Chasel Hospital", "Kankia / Dawaki II", "Runka / Marnona Road Opp. N.D.A.", "Kankia Road / KG Bala Kankaba", "Wurno / Runka Rd, KG Col. Iliyasu Katsina (Rtd)", "Safana Road / KG Labo Jibia", "Kofar Gidan Mamman Katsina", "Munkaila Road / KG Alh. Adamu", "Ruwan Godiya Road / KG Abbas Haruna", "Capital School Gate / Isa Kaita", "Waff Rd NNDC Mall", "Opp Angel Garden Suites", "Opp African Continental Hotel", "Outside Water Board Alimi", "Beside SIECOM Office", "Opp. Baffia Hotel", "Opp Dima Water", "Beside Car Wash", "Opp. Access Bank / Ung. Sarki", "Beside Amana Printing", "Opp Nashmir College", "Beside FTC Gate", "Opposite Hadidi Shopping Complex", "Beside Yusuf Dantsoho Primary", "Beside Ostrich Bakeries Ung Sarki", "Before Sch of Home Economics", "Besides Ostrich Bakeries Ung. Sarki", "Beside 212 Bakeries", "Outside LEA Gate", "Opp. Printing Press", "Opp Big Treat", "Opp FCMB Ungwan Sarki", "Opp Cherry Hearts School", "Opp Steam Pot Restaurant", "Opp. Adamawa State Liaison", "Opp Dialogue Pharmacy", "Pri. Health Care Clinic", "Behind Sultan's House", "Before Adamawa State Liaison Office", "Capital School Back Gate"]};
const SEED = Object.entries(WARDS).flatMap(([ward, names], w) =>
  names.map((n, i) => `${ward}, ${n} · 18/09/0${w + 1}/${String(i + 1).padStart(3, '0')}`));

const PARTIES = ['APC', 'PDP', 'ADC', 'ADP', 'NRM', 'LP', 'NNPP', 'Others'];
const ALERTS = new Set(['Late materials / officials', 'BVAS / device failure', 'Long queues / overcrowding', 'Vote buying / inducement',
  'Intimidation / violence', 'Ballot box snatching / tampering', 'Voter or agent denied access', 'Other incident']);
const WEEK = 7 * 864e5;

async function init() {
  await q(`CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL, card_no TEXT UNIQUE NOT NULL, pw TEXT NOT NULL, data JSONB NOT NULL)`);
  await q(`CREATE TABLE IF NOT EXISTS reports (id BIGSERIAL PRIMARY KEY, data JSONB NOT NULL)`);
  await q(`CREATE TABLE IF NOT EXISTS results (id TEXT PRIMARY KEY, election TEXT NOT NULL, pu TEXT NOT NULL, cert BOOLEAN NOT NULL DEFAULT FALSE, data JSONB NOT NULL, sheet TEXT)`);
  await q(`CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value JSONB NOT NULL)`);
  await q(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, role TEXT NOT NULL, aid TEXT, expires BIGINT NOT NULL)`);
  // Seed only when the list is missing or empty, so added units survive restarts.
  await q(`INSERT INTO config (key, value) VALUES ('pus', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value WHERE config.value = '[]'::jsonb`, [JSON.stringify(SEED)]);
  await q(`CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, n INT NOT NULL, until BIGINT NOT NULL)`);
  // Keep these tables closed to Supabase's public API; this server connects as their owner.
  for (const t of ['agents', 'reports', 'results', 'config', 'sessions', 'tries']) await q(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`);
  await q('DELETE FROM sessions WHERE expires < $1', [Date.now()]);
  await q('DELETE FROM tries WHERE until < $1', [Date.now()]);
}

const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
const checkPw = (pw, stored) => same(hash(pw, stored.split(':')[0]), stored);
const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const num = v => Math.min(1e7, Math.max(0, Math.floor(+v || 0)));
const digits = v => String(v || '').replace(/\D/g, '');
const image = v => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v || '') ? v : '';
const fail = (status, message) => Object.assign(new Error(message), { status });
const tally = b => {
  const votes = {}; let valid = 0;
  for (const p of PARTIES) { votes[p] = num((b.votes || {})[p]); valid += votes[p]; }
  return { votes, valid, reg: num(b.reg), acc: num(b.acc), rej: num(b.rej) };
};

async function tx(fn) {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const out = await fn(c); await c.query('COMMIT'); return out; }
  catch (e) { await c.query('ROLLBACK'); throw e; }
  finally { c.release(); }
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));
const route = (method, url, ...fns) => app[method](url, ...fns.slice(0, -1), (req, res, next) => fns[fns.length - 1](req, res).catch(next));

const cookie = req => (/(?:^|;\s*)sid=([a-f0-9]+)/.exec(req.headers.cookie || '') || [])[1];
let ready;
app.use('/api', async (req, res, next) => {
  try {
    if (!DB || !ADMIN_PASSWORD) return res.status(500).json({ error: 'Set DATABASE_URL and ADMIN_PASSWORD in Vercel, then redeploy.' });
    await (ready = ready || init().catch(e => { ready = null; throw e; }));
    req.me = { role: null, aid: null };
    const t = cookie(req);
    if (t) {
      const { rows } = await q('SELECT role, aid FROM sessions WHERE token = $1 AND expires > $2', [t, Date.now()]);
      if (rows[0]) req.me = rows[0];
    }
    res.set('Cache-Control', 'no-store');
    next();
  } catch (e) { next(e); }
});
async function signIn(req, res, role, aid) {
  if (cookie(req)) await q('DELETE FROM sessions WHERE token = $1', [cookie(req)]);
  const t = crypto.randomBytes(32).toString('hex');
  await q('INSERT INTO sessions (token, role, aid, expires) VALUES ($1, $2, $3, $4)', [t, role, aid, Date.now() + WEEK]);
  res.cookie('sid', t, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: WEEK });
}
const admin = (req, res, next) => req.me.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only.' });

// Slow down password guessing: 10 wrong tries per address and account in 10 minutes.
async function guard(key) {
  const { rows } = await q('SELECT n FROM tries WHERE key = $1 AND until > $2', [key, Date.now()]);
  if (rows[0] && rows[0].n >= 10) throw fail(429, 'Too many wrong attempts. Wait 10 minutes.');
  return () => q(`INSERT INTO tries (key, n, until) VALUES ($1, 1, $2) ON CONFLICT (key) DO UPDATE SET
    n = CASE WHEN tries.until > $3 THEN tries.n + 1 ELSE 1 END,
    until = CASE WHEN tries.until > $3 THEN tries.until ELSE EXCLUDED.until END`, [key, Date.now() + 6e5, Date.now()]);
}

async function activeAgent(req) {
  if (req.me.role !== 'agent') throw fail(401, 'Please sign in.');
  const { rows } = await q('SELECT data FROM agents WHERE id = $1', [req.me.aid]);
  if (!rows[0] || rows[0].data.status !== 'active') throw fail(401, 'Your account is not active yet.');
  return rows[0].data;
}

route('get', '/api/state', async (req, res) => {
  const me = req.me, isAdmin = me.role === 'admin', aid = me.role === 'agent' ? me.aid : null;
  const [a, rp, rs, c] = await Promise.all([
    q('SELECT data FROM agents'),
    q(`SELECT id, data FROM reports ${isAdmin ? '' : "WHERE data->>'aid' = $1"} ORDER BY id DESC`, isAdmin ? [] : [aid]),
    q('SELECT data FROM results ORDER BY id'),
    q("SELECT value FROM config WHERE key = 'pus'")
  ]);
  const agents = a.rows.map(r => r.data).sort((x, y) => x.ts - y.ts).map(x => {
    if (isAdmin) return x;
    const { bank, acctNo, acctName, ...own } = x;
    if (x.id === aid) return own;
    const { id, name, gender, pu, status, cardNo, issued, ts } = x;
    return { id, name, gender, pu, status, cardNo, issued, ts };
  });
  const body = JSON.stringify({
    agents: agents.map(x => x.photo ? { ...x, photo: '/api/files/photo/' + x.id } : x),
    reports: rp.rows.map(r => ({ ...r.data, id: Number(r.id) })),
    results: rs.rows.map(r => r.data).filter(r => isAdmin || r.aid === aid),
    pus: c.rows[0] ? c.rows[0].value : [],
    me: { role: me.role, aid: me.aid }
  });
  const tag = '"' + crypto.createHash('sha1').update(body).digest('base64') + '"';
  res.set('ETag', tag);
  if (req.headers['if-none-match'] === tag) return res.status(304).end();
  res.type('application/json').send(body);
});

route('post', '/api/admin/login', async (req, res) => {
  const miss = await guard(req.ip + ' admin');
  if (!same(req.body.password || '', ADMIN_PASSWORD)) { await miss(); throw fail(401, 'Wrong password.'); }
  await signIn(req, res, 'admin', null);
  res.json({ ok: true });
});

route('post', '/api/login', async (req, res) => {
  const id = str(req.body.phone, 30).toUpperCase(), miss = await guard(req.ip + ' ' + id);
  const phone = /^[\d\s+-]+$/.test(id) ? digits(id) : '';
  const { rows } = await q('SELECT id, pw, data FROM agents WHERE card_no = $1 OR phone = $2', [id, phone]);
  const a = rows[0];
  if (!a || !checkPw(req.body.password || '', a.pw)) { await miss(); throw fail(401, 'Wrong agent tag or password.'); }
  if (a.data.status === 'revoked') throw fail(403, 'This ID card has been revoked. Contact the admin.');
  await signIn(req, res, 'agent', a.id);
  res.json({ id: a.id });
});

route('post', '/api/logout', async (req, res) => {
  if (cookie(req)) await q('DELETE FROM sessions WHERE token = $1', [cookie(req)]);
  res.clearCookie('sid');
  res.json({ ok: true });
});

route('post', '/api/register', async (req, res) => {
  const b = req.body, phone = digits(b.phone);
  const a = { id: 'a' + crypto.randomBytes(9).toString('hex'), name: str(b.name, 100), phone, status: 'pending', ts: Date.now(), issued: null, pay: null, photo: image(b.photo) };
  for (const k of ['gender', 'pu', 'dob', 'adr', 'pvc', 'bank', 'acctNo', 'acctName']) a[k] = str(b[k]);
  if (!a.name || phone.length < 7 || !a.pu) throw fail(400, 'Name, phone number and polling unit are required.');
  if (String(b.password || '').length < 6) throw fail(400, 'Password must be at least 6 characters.');
  await tx(async c => {
    await c.query('SELECT pg_advisory_xact_lock(1809)'); // one registration at a time keeps tags sequential
    if ((await c.query('SELECT 1 FROM agents WHERE phone = $1', [phone])).rows.length) throw fail(409, 'This phone number is already registered. Sign in instead.');
    const { rows } = await c.query('SELECT card_no FROM agents');
    const next = rows.reduce((n, r) => Math.max(n, Number(r.card_no.split('-').pop())), 0) + 1;
    a.cardNo = 'MLMT-DKG-' + String(next).padStart(4, '0');
    await c.query('INSERT INTO agents (id, phone, card_no, pw, data) VALUES ($1, $2, $3, $4, $5)', [a.id, phone, a.cardNo, hash(b.password), JSON.stringify(a)]);
  });
  await signIn(req, res, 'agent', a.id);
  res.json({ id: a.id });
});

route('post', '/api/reports', async (req, res) => {
  const a = await activeAgent(req), b = req.body, type = str(b.type, 80), text = str(b.text, 4000);
  if (!type || !text) throw fail(400, 'Write the update first.');
  const report = { aid: a.id, election: 'ml', type, sev: ALERTS.has(type) ? 'alert' : 'info', title: str(b.title), text, pu: a.pu, name: a.name, ts: Date.now() };
  await q('INSERT INTO reports (data) VALUES ($1)', [JSON.stringify(report)]);
  res.json({ ok: true });
});

route('post', '/api/results', async (req, res) => {
  const a = await activeAgent(req), sheet = image(req.body.sheet), id = 'ml_' + a.id;
  if (!sheet) throw fail(400, 'Upload a photo of the signed result sheet.');
  const r = { id, aid: a.id, election: 'ml', pu: a.pu, name: a.name, ...tally(req.body), note: str(req.body.note, 1000), hasSheet: true, cert: false, certTs: null, corrected: false, ts: Date.now() };
  const out = await q(`INSERT INTO results (id, election, pu, cert, data, sheet) VALUES ($1, 'ml', $2, FALSE, $3, $4)
    ON CONFLICT (id) DO UPDATE SET pu = EXCLUDED.pu, data = EXCLUDED.data, sheet = EXCLUDED.sheet WHERE results.cert = FALSE`, [id, a.pu, JSON.stringify(r), sheet]);
  if (!out.rowCount) throw fail(409, 'This result is already certified by admin.');
  res.json({ ok: true });
});

route('get', '/api/files/sheet/:id', async (req, res) => {
  const { rows } = await q('SELECT sheet, data FROM results WHERE id = $1', [req.params.id]);
  const r = rows[0];
  if (!r || !r.sheet || !(req.me.role === 'admin' || req.me.aid === r.data.aid)) throw fail(404, 'Sheet not found.');
  const [head, body] = r.sheet.split(',');
  res.set('Content-Type', head.slice(5, head.indexOf(';')));
  res.set('X-Content-Type-Options', 'nosniff');
  res.send(Buffer.from(body, 'base64'));
});

route('get', '/api/files/photo/:id', async (req, res) => {
  if (!(req.me.role === 'admin' || req.me.aid === req.params.id)) throw fail(404, 'Photo not found.');
  const { rows } = await q('SELECT data FROM agents WHERE id = $1', [req.params.id]);
  const photo = rows[0] && image(rows[0].data.photo);
  if (!photo) throw fail(404, 'Photo not found.');
  const [head, body] = photo.split(',');
  res.set('Content-Type', head.slice(5, head.indexOf(';')));
  res.set('X-Content-Type-Options', 'nosniff');
  res.send(Buffer.from(body, 'base64'));
});

route('patch', '/api/agents/:id', admin, async (req, res) => {
  const b = req.body;
  await tx(async c => {
    const { rows } = await c.query('SELECT data FROM agents WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (!rows[0]) throw fail(404, 'Agent not found.');
    const a = rows[0].data;
    if (['pending', 'active', 'revoked'].includes(b.status)) a.status = b.status;
    if (a.status === 'active' && !a.issued) a.issued = Date.now();
    if (b.pay !== undefined) a.pay = b.pay;
    await c.query('UPDATE agents SET data = $2 WHERE id = $1', [req.params.id, JSON.stringify(a)]);
  });
  res.json({ ok: true });
});

route('post', '/api/agents/:id/password', admin, async (req, res) => {
  const pw = String(req.body.password || '');
  if (pw.length < 6) throw fail(400, 'Password must be at least 6 characters.');
  const out = await q('UPDATE agents SET pw = $2 WHERE id = $1', [req.params.id, hash(pw)]);
  if (!out.rowCount) throw fail(404, 'Agent not found.');
  await q('DELETE FROM sessions WHERE aid = $1', [req.params.id]);
  res.json({ ok: true });
});

route('patch', '/api/results/:id', admin, async (req, res) => {
  const b = req.body;
  await tx(async c => {
    await c.query('SELECT pg_advisory_xact_lock(1810)');
    const { rows } = await c.query('SELECT data FROM results WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw fail(404, 'Result not found.');
    const r = rows[0].data;
    if (b.votes) Object.assign(r, tally(b));
    if (b.corrected) r.corrected = true;
    if (b.cert === true) {
      const others = await c.query('SELECT id, data FROM results WHERE election = $1 AND pu = $2 AND id <> $3', [r.election, r.pu, r.id]);
      for (const o of others.rows) await c.query('UPDATE results SET cert = FALSE, data = $2 WHERE id = $1', [o.id, JSON.stringify({ ...o.data, cert: false })]);
      r.cert = true; r.certTs = Date.now();
    } else if (b.cert === false) r.cert = false;
    await c.query('UPDATE results SET cert = $2, data = $3 WHERE id = $1', [r.id, !!r.cert, JSON.stringify(r)]);
  });
  res.json({ ok: true });
});

route('put', '/api/config/pus', admin, async (req, res) => {
  const rows = Array.isArray(req.body.rows) ? [...new Set(req.body.rows.map(x => str(x)).filter(x => x.includes(',')))] : [];
  if (!rows.length) throw fail(400, 'The list is empty.');
  await q(`INSERT INTO config (key, value) VALUES ('pus', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(rows)]);
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error. Try again.' : err.message });
});

module.exports = app;
if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log('Portal running'));
