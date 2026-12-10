import express from "express";
import multer from "multer";
import path from "path";
// import fs from "fs";  

import { htmlReturn } from "./htmlRouteHandler.js";

const app = express();


// dest dene par multer file ko 'uploads/' folder mein save kar deta hai
const upload = multer({ dest: 'uploads/' });

// ---------- Multer config ----------
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, 'uploads/'),
//   filename: (req, file, cb) => {
//     const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
//     cb(null, unique + path.extname(file.originalname));
//   },
// });

// const upload = multer({
//   storage,
//   limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
//   fileFilter: (req, file, cb) => {
//     if (file.mimetype.startsWith('image/')) cb(null, true);
//     else cb(new Error('Sirf image allowed hai'), false);
//   },
// });
// uploaded files browser mein dekhne ke liye: /uploads/<filename>
// app.use('/pic', express.static('uploads'));

// middlware check karke
app.use('/pic',(req,res,next)=>{
    const role = 'admiasdfn'
    if(role == 'admin')
    {
        next();
        return;
    }
    res.status(403).json({msg:"You don't have permission to access this..."})
} ,express.static('uploads'));

app.get('/',htmlReturn);

// 'avatar' = HTML input ka name. Kuch bhi rakh sakte ho, bas dono jagah same ho.
app.post('/single', upload.single('avatar'), (req, res) => {
    console.log(req.headers);
  console.log('req.body :', req.body);
  console.log('req.file :', req.file);
  res.json({ body: req.body, file: req.file });
});

app.post('/many', upload.array('photos', 3), (req, res) => {
    console.log(req.headers);
  console.log('req.files:', req.files);
  res.json({ body: req.body, files: req.files });
});

app.use((err, req, res, next) => {
console.log("Error kya hai --> ",err.message)
console.log("Body in error bana ki nahi ",req.body);
console.log("File in error bana ki nahi ",req.file);
  if (err instanceof multer.MulterError) {
    // err.code: LIMIT_UNEXPECTED_FILE, LIMIT_FILE_SIZE, LIMIT_FILE_COUNT ...
    return res.status(400).json({ type: 'MulterError', code: err.code, message: err.message });
  }
  res.status(400).json({ type: 'OtherError', message: err.message });
});

app.listen(3000,()=>{console.log("Server started at 3000")});