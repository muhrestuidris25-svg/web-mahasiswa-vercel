const { Pool } = require('pg');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

module.exports = async (req, res) => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mahasiswa (
        nama VARCHAR(100) NOT NULL,
        nim VARCHAR(20) PRIMARY KEY,
        prodi VARCHAR(50) NOT NULL,
        fakultas VARCHAR(80) NOT NULL,
        email VARCHAR(100)
      )
    `);

    await pool.query(`
      INSERT INTO mahasiswa (nama, nim, prodi, fakultas, email)
      VALUES ('Iswandi', '23111120', 'Teknik Sipil', 'Sains dan Teknologi', 'muhrestuidris25@gmail.com')
      ON CONFLICT (nim) DO NOTHING
    `);

    const { rows } = await pool.query(
      'SELECT nama, nim, prodi, fakultas, email FROM mahasiswa'
    );

    const trs = rows.map(r => `
      <tr>
        <td>${esc(r.nama)}</td>
        <td>${esc(r.nim)}</td>
        <td>${esc(r.prodi)}</td>
        <td>${esc(r.fakultas)}</td>
        <td>${esc(r.email)}</td>
      </tr>`).join('');

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><title>Data Mahasiswa - PaaS</title></head>
<body>
  <h2>Data Mahasiswa</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <tr><th>Nama</th><th>NIM</th><th>Prodi</th><th>Fakultas</th><th>Email</th></tr>
    ${trs}
  </table>
</body>
</html>`);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Error database: ' + err.message);
  }
};
