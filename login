
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Login - Sistem Data Mahasiswa</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    background: linear-gradient(135deg, #101c3a, #344f83);
}

.login-container {
    width: 380px;
    padding: 35px;
    background: white;
    border-radius: 16px;
    box-shadow: 0 10px 35px rgba(0,0,0,0.2);
}

.login-container h2 {
    text-align: center;
    color: #1e3158;
    margin-bottom: 10px;
}

.subtitle {
    text-align: center;
    color: #777;
    font-size: 13px;
    margin-bottom: 30px;
}

.form-group {
    margin-bottom: 20px;
}

label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    color: #333;
}

input {
    width: 100%;
    padding: 13px;
    border: 1px solid #ddd;
    border-radius: 8px;
    outline: none;
}

input:focus {
    border-color: #3156a3;
}

button {
    width: 100%;
    padding: 13px;
    border: none;
    border-radius: 8px;
    background: #3156a3;
    color: white;
    font-size: 15px;
    cursor: pointer;
}

button:hover {
    background: #203e7d;
}

#message {
    text-align: center;
    margin-top: 15px;
    font-size: 13px;
    color: red;
}

.footer {
    text-align: center;
    margin-top: 25px;
    color: #888;
    font-size: 12px;
}
</style>
</head>

<body>

<div class="login-container">
    <h2>Login</h2>
    <p class="subtitle">Sistem Informasi Data Mahasiswa</p>

    <form id="loginForm">
        <div class="form-group">
            <label>Username</label>
            <input
                type="text"
                id="username"
                placeholder="Masukkan username"
                required
            >
        </div>

        <div class="form-group">
            <label>Password</label>
            <input
                type="password"
                id="password"
                placeholder="Masukkan password"
                required
            >
        </div>

        <button type="submit">Masuk</button>
        <p id="message"></p>
    </form>

    <div class="footer">
        © 2026 Sistem Data Mahasiswa
    </div>
</div>

<script>
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    // Contoh akun untuk demonstrasi
    if (username === "admin" && password === "admin123") {
        message.style.color = "green";
        message.textContent = "Login berhasil!";

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1000);

    } else {
        message.style.color = "red";
        message.textContent = "Username atau password salah!";
    }
});
</script>

</body>
</html>
