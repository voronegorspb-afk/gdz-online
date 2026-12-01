const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "change-this-admin-key";
const DB = path.join(__dirname, "data.json");

app.use(express.json({limit:"2mb"}));
app.use(express.static(path.join(__dirname, "public")));

function readDB() {
  try { return JSON.parse(fs.readFileSync(DB, "utf8")); }
  catch { return { books: [], solutions: [] }; }
}
function writeDB(data) { fs.writeFileSync(DB, JSON.stringify(data, null, 2)); }

app.get("/api/catalog", (req,res) => {
  const db = readDB();
  const q = String(req.query.q || "").toLowerCase();
  const grade = req.query.grade || "";
  const subject = req.query.subject || "";
  let books = db.books.filter(b =>
    (!grade || String(b.grade) === grade) &&
    (!subject || b.subject === subject) &&
    (!q || [b.title,b.author,b.subject,String(b.grade)].join(" ").toLowerCase().includes(q))
  );
  res.json({books, subjects:[...new Set(db.books.map(b=>b.subject))].sort()});
});

app.get("/api/solutions", (req,res) => {
  const db = readDB();
  const q = String(req.query.q || "").toLowerCase();
  const results = db.solutions.filter(s =>
    (!req.query.bookId || s.bookId === req.query.bookId) &&
    (!req.query.number || String(s.number) === String(req.query.number)) &&
    (!q || [s.number,s.title,s.answer,s.explanation].join(" ").toLowerCase().includes(q))
  );
  res.json(results);
});

app.post("/api/admin/books", (req,res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) return res.status(401).json({error:"Неверный ключ администратора"});
  const {title,author,grade,subject} = req.body;
  if (!title || !author || !grade || !subject) return res.status(400).json({error:"Заполните все поля"});
  const db = readDB();
  const book = {id:Date.now().toString(), title, author, grade:Number(grade), subject};
  db.books.push(book); writeDB(db); res.status(201).json(book);
});

app.post("/api/admin/solutions", (req,res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) return res.status(401).json({error:"Неверный ключ администратора"});
  const {bookId,number,title,answer,explanation} = req.body;
  if (!bookId || !number || !answer) return res.status(400).json({error:"Нужны учебник, номер и ответ"});
  const db = readDB();
  const item = {id:Date.now().toString(),bookId,number:String(number),title:title||"",answer,explanation:explanation||""};
  db.solutions.push(item); writeDB(db); res.status(201).json(item);
});

app.delete("/api/admin/solutions/:id", (req,res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) return res.status(401).json({error:"Неверный ключ администратора"});
  const db = readDB(); const before = db.solutions.length;
  db.solutions = db.solutions.filter(s=>s.id!==req.params.id);
  if (before===db.solutions.length) return res.status(404).json({error:"Не найдено"});
  writeDB(db); res.json({ok:true});
});

app.get("*", (req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT, ()=>console.log(`ГДЗ Онлайн запущен: http://localhost:${PORT}`));
