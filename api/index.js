const { Pool } = require('pg');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getFormBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return Object.fromEntries(new URLSearchParams(req.body));
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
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

    if (req.method === 'POST') {
      const body = await getFormBody(req);
      const action = body.action;

      if (action === 'create') {
        await pool.query(
          `INSERT INTO mahasiswa (nim, nama, prodi, fakultas, email)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (nim) DO UPDATE SET
             nama = EXCLUDED.nama,
             prodi = EXCLUDED.prodi,
             fakultas = EXCLUDED.fakultas,
             email = EXCLUDED.email`,
          [body.nim.trim(), body.nama.trim(), body.prodi.trim(), body.fakultas.trim(), body.email.trim()]
        );
      } else if (action === 'update') {
        await pool.query(
          `UPDATE mahasiswa SET nim=$1, nama=$2, prodi=$3, fakultas=$4, email=$5 WHERE nim=$6`,
          [body.nim.trim(), body.nama.trim(), body.prodi.trim(), body.fakultas.trim(), body.email.trim(), body.old_nim]
        );
      } else if (action === 'delete') {
        await pool.query(`DELETE FROM mahasiswa WHERE nim=$1`, [body.nim]);
      }

      res.statusCode = 303;
      res.setHeader('Location', '/');
      return res.end();
    }

    const url = new URL(req.url, 'http://localhost');
    const editNim = (req.query && req.query.edit) || url.searchParams.get('edit');

    let editRow = null;
    if (editNim) {
      const editRes = await pool.query(
        'SELECT nama, nim, prodi, fakultas, email FROM mahasiswa WHERE nim=$1',
        [editNim]
      );
      editRow = editRes.rows[0] || null;
    }

    const { rows } = await pool.query(
      'SELECT nama, nim, prodi, fakultas, email FROM mahasiswa ORDER BY nim ASC'
    );

    const trs = rows.map(r => `
      <tr>
        <td>${esc(r.nama)}</td>
        <td>${esc(r.nim)}</td>
        <td>${esc(r.prodi)}</td>
        <td>${esc(r.fakultas)}</td>
        <td>${esc(r.email)}</td>
        <td>
          <a href="/?edit=${encodeURIComponent(r.nim)}">Edit</a> |
          <form method="POST" action="/" style="display:inline" onsubmit="return confirm('Hapus data ini?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="nim" value="${esc(r.nim)}">
            <button type="submit">Hapus</button>
          </form>
        </td>
      </tr>`).join('');

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>CRUD Data Mahasiswa - PaaS</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; }
    form.box { max-width: 420px; margin-bottom: 24px; padding: 14px; border: 1px solid #ccc; }
    label { display: block; margin-top: 8px; font-weight: bold; }
    input[type=text], input[type=email] { width: 100%; padding: 6px; box-sizing: border-box; }
    button { margin-top: 10px; padding: 6px 12px; cursor: pointer; }
    table { border-collapse: collapse; }
    th, td { border: 1px solid #444; padding: 8px 10px; }
  </style>
</head>
<body>
  <h2>${editRow ? 'Edit Data Mahasiswa' : 'Tambah Data Mahasiswa'}</h2>
  <form class="box" method="POST" action="/">
    <input type="hidden" name="action" value="${editRow ? 'update' : 'create'}">
    ${editRow ? `<input type="hidden" name="old_nim" value="${esc(editRow.nim)}">` : ''}
    <label>Nama</label>
    <input type="text" name="nama" value="${editRow ? esc(editRow.nama) : ''}" required>
    <label>NIM</label>
    <input type="text" name="nim" value="${editRow ? esc(editRow.nim) : ''}" required>
    <label>Prodi</label>
    <input type="text" name="prodi" value="${editRow ? esc(editRow.prodi) : ''}" required>
    <label>Fakultas</label>
    <input type="text" name="fakultas" value="${editRow ? esc(editRow.fakultas) : ''}" required>
    <label>Email</label>
    <input type="email" name="email" value="${editRow ? esc(editRow.email) : ''}" required>
    <button type="submit">${editRow ? 'Simpan Perubahan' : 'Tambah Data'}</button>
    ${editRow ? '<a href="/" style="margin-left:10px;">Batal</a>' : ''}
  </form>

  <h2>Data Mahasiswa</h2>
  <table>
    <tr>
      <th>Nama</th><th>NIM</th><th>Prodi</th><th>Fakultas</th><th>Email</th><th>Aksi</th>
    </tr>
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
