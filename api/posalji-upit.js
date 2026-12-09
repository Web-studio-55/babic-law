// Vlastito slanje upita s kontakt forme — Vercel serverless + Resend API.
// Očekuje POST JSON: { ime, email, predmet, poruka, _honey }
// Šalje na office@marijanababic.com; RESEND_API_KEY se postavlja kao env varijabla projekta.

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, greska: 'Samo POST' });
  }

  const { ime, email, predmet, poruka, _honey } = req.body || {};

  // honeypot: botovi ispune skriveno polje — tiho "uspije" bez slanja
  if (_honey) return res.status(200).json({ ok: true });

  if (!ime || !email || !poruka) {
    return res.status(400).json({ ok: false, greska: 'Nedostaju obavezna polja' });
  }
  if (String(poruka).length > 10000 || String(ime).length > 200 || String(email).length > 200) {
    return res.status(400).json({ ok: false, greska: 'Predugačak sadržaj' });
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(503).json({ ok: false, greska: 'E-mail servis još nije konfiguriran' });
  }

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Web stranica Babić <upiti@babic-law.com>',
      to: ['office@marijanababic.com'],
      reply_to: String(email),
      subject: String(predmet || 'Upit s web stranice').slice(0, 200),
      text:
        'Novi upit s web stranice www.babic-law.com\n\n' +
        'Ime i prezime: ' + ime + '\n' +
        'E-mail: ' + email + '\n\n' +
        'Poruka:\n' + poruka + '\n',
    }),
  });

  if (!r.ok) {
    const detalj = await r.text().catch(() => '');
    console.error('Resend greška:', r.status, detalj.slice(0, 300));
    return res.status(502).json({ ok: false, greska: 'Slanje nije uspjelo' });
  }

  return res.status(200).json({ ok: true });
};
