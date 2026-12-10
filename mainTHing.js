// const multer = require('multer');
// const path = require('path');

// // 1. STORAGE: kahan aur kis naam se save hogi
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, 'uploads/'),
//   filename: (req, file, cb) => {
//     const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
//     cb(null, unique + path.extname(file.originalname));
//   },
// });

// // 2. FILTER: kaunsi file allowed hai
// const fileFilter = (req, file, cb) => {
//   if (file.mimetype.startsWith('image/')) cb(null, true);
//   else cb(new Error('Sirf image allowed hai'), false);
// };

// // 3. LIMITS: size ya count ki hadd
// const limits = { fileSize: 2 * 1024 * 1024 }; // 2 MB

// // upload object banao
// const upload = multer({ storage, fileFilter, limits });

// // 4. MIDDLEWARE: route mein lagao (yahan naam match hona zaroori hai)
// app.post('/profile', upload.single('avatar'), (req, res) => {
//   res.json({ body: req.body, file: req.file });
// });