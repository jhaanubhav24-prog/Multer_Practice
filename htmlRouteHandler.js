export const htmlReturn = (req,res)=>{
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Multer Practice</title>
  <style>
    body { font-family: sans-serif; max-width: 700px; margin: 30px auto; padding: 0 15px; }
    form { border: 1px solid #aaa; padding: 15px; margin-bottom: 20px; border-radius: 8px; }
    h3 { margin-top: 0; }
    input, button { margin: 5px 0; display: block; }
    pre { background: #111; color: #0f0; padding: 12px; overflow: auto; border-radius: 6px; }
    img { max-width: 200px; display: block; margin-top: 10px; }
  </style>
</head>
<body>
  <h2>Multer Practice</h2>

  <!-- Test 1: single file, naam MATCH karta hai (avatar = avatar) -->
  <form action="/single" method="POST" enctype="multipart/form-data">
    <h3>1. Single upload (sahi naam)</h3>
    <input type="text" name="username" placeholder="username">
    <input type="file" name="avatar">
    <button>Upload</button>
  </form>

  <!-- Test 2: naam MATCH NAHI karta -> Unexpected field error -->
  <form action="/single" method="POST" enctype="multipart/form-data">
    <h3>2. Galat naam (error dekhne ke liye)</h3>
    <input type="file" name="photo">
    <button>Upload</button>
  </form>

  <!-- Test 3: multiple files, max 3 -->
  <form action="/many" method="POST" enctype="multipart/form-data">
    <h3>3. Multiple upload (max 3)</h3>
    <input type="file" name="photos" multiple>
    <button>Upload</button>
  </form>

  <!-- Test 4: enctype hataya hua -> multer kuch nahi dekhega -->
  <form action="/single" method="POST">
    <h3>4. enctype ke bina (req.file undefined aayega)</h3>
    <input type="text" name="username" placeholder="username">
    <input type="file" name="avatar">
    <button>Upload</button>
  </form>

  <h3>Server ka response:</h3>
  <pre id="out">Abhi kuch nahi...</pre>
  <div id="preview"></div>

  <script>
    // Page reload na ho, isliye fetch se submit karte hain
    document.querySelectorAll('form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        console.log(res.headers);
        const data = await res.json();
        document.getElementById('out').textContent =
          'Status: ' + res.status + '\\n' + JSON.stringify(data, null, 2);

        const preview = document.getElementById('preview');
        preview.innerHTML = '';
        const files = data.file ? [data.file] : (data.files || []);
        files.forEach(f => {
          const img = document.createElement('img');
          img.src = '/uploads/' + f.filename;
          preview.appendChild(img);
        });
      });
    });
  </script>
</body>
</html>`)
};