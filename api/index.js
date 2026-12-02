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

    const trs = rows.length === 0
      ? `<tr><td colspan="6" class="empty">Belum ada data mahasiswa.</td></tr>`
      : rows.map(r => `
        <tr>
          <td><strong>${esc(r.nama)}</strong></td>
          <td><span class="nim-pill">${esc(r.nim)}</span></td>
          <td>${esc(r.prodi)}</td>
          <td>${esc(r.fakultas)}</td>
          <td>${esc(r.email)}</td>
          <td>
            <div class="actions">
              <a class="btn btn-edit" href="/?edit=${encodeURIComponent(r.nim)}">Edit</a>
              <form method="POST" action="/" style="margin:0" onsubmit="return confirm('Hapus data ini?')">
                <input type="hidden" name="action" value="delete">
                <input type="hidden" name="nim" value="${esc(r.nim)}">
                <button type="submit" class="btn btn-del">Hapus</button>
              </form>
            </div>
          </td>
        </tr>`).join('');

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sistem Data Mahasiswa - PaaS</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      padding: 28px 20px;
    }
    .container { max-width: 1120px; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 24px;
    }
    .header h1 { margin: 0; font-size: 24px; color: #0f172a; }
    .header p { margin: 4px 0 0; font-size: 14px; color: #64748b; }
    .badges { display: flex; gap: 8px; align-items: center; }
    .badge {
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .badge-paas { background: #ede9fe; color: #6d28d9; }
    .badge-count { background: #e2e8f0; color: #334155; }
    .grid {
      display: grid;
      grid-template-columns: 340px 1fr;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
    .card {
      background: #ffffff;
      border-radius: 14px;
      padding: 20px;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.06);
      border: 1px solid #e2e8f0;
    }
    .card h2 {
      margin: 0 0 16px;
      font-size: 17px;
      color: #1e293b;
      padding-bottom: 10px;
      border-bottom: 1px solid #f1f5f9;
    }
    label {
      display: block;
      margin: 12px 0 5px;
      font-size: 13px;
      font-weight: 600;
      color: #334155;
    }
    input[type=text], input[type=email] {
      width: 100%;
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    input:focus {
      border-color: #6d28d9;
      box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.12);
    }
    .btn-row { display: flex; gap: 8px; margin-top: 16px; }
    .btn {
      border: none;
      border-radius: 8px;
      padding: 9px 15px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
      transition: opacity 0.15s;
    }
    .btn:hover { opacity: 0.9; }
    .btn-primary { background: #6d28d9; color: #fff; flex: 1; text-align: center; }
    .btn-cancel { background: #e2e8f0; color: #334155; }
    .btn-edit { background: #fef3c7; color: #b45309; padding: 5px 10px; font-size: 12px; }
    .btn-del { background: #fee2e2; color: #b91c1c; padding: 5px 10px; font-size: 12px; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th {
      text-align: left;
      background: #f8fafc;
      color: #475569;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 11px 12px;
      border-bottom: 2px solid #e2e8f0;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }
    tr:hover td { background: #f8fafc; }
    .nim-pill {
      font-family: monospace;
      background: #f1f5f9;
      padding: 3px 7px;
      border-radius: 6px;
      font-size: 13px;
    }
    .actions { display: flex; gap: 6px; align-items: center; }
    .empty { text-align: center; color: #94a3b8; padding: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>Sistem Data Mahasiswa</h1>
        <p>Manajemen Data Akademik (CRUD)</p>
      </div>
      <div class="badges">
        <span class="badge badge-paas">PaaS • Vercel + Neon Cloud</span>
        <span class="badge badge-count">${rows.length} Mahasiswa</span>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>${editRow ? 'Edit Data Mahasiswa' : 'Tambah Data Baru'}</h2>
        <form method="POST" action="/">
          <input type="hidden" name="action" value="${editRow ? 'update' : 'create'}">
          ${editRow ? `<input type="hidden" name="old_nim" value="${esc(editRow.nim)}">` : ''}
          <label>Nama Lengkap</label>
          <input type="text" name="nama" placeholder="Contoh: Iswandi" value="${editRow ? esc(editRow.nama) : ''}" required>
          <label>NIM</label>
          <input type="text" name="nim" placeholder="Contoh: 23111120" value="${editRow ? esc(editRow.nim) : ''}" required>
          <label>Program Studi</label>
          <input type="text" name="prodi" placeholder="Contoh: Teknik Sipil" value="${editRow ? esc(editRow.prodi) : ''}" required>
          <label>Fakultas</label>
          <input type="text" name="fakultas" placeholder="Contoh: Sains dan Teknologi" value="${editRow ? esc(editRow.fakultas) : ''}" required>
          <label>Email</label>
          <input type="email" name="email" placeholder="nama@gmail.com" value="${editRow ? esc(editRow.email) : ''}" required>
          <div class="btn-row">
            <button type="submit" class="btn btn-primary">${editRow ? 'Simpan Perubahan' : '+ Tambah Data'}</button>
            ${editRow ? '<a href="/" class="btn btn-cancel">Batal</a>' : ''}
          </div>
        </form>
      </div>

      <div class="card">
        <h2>Daftar Mahasiswa</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama</th><th>NIM</th><th>Prodi</th><th>Fakultas</th><th>Email</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${trs}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Error database: ' + err.message);
  }
};
