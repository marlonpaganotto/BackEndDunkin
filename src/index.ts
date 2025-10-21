import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import users from "./users.json";
import jwt from "jsonwebtoken";
import path from "path";
import { promises as fs } from "fs";
import { upload } from "./upload";


dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

const IMAGES_DIR = path.join(process.cwd(), "public", "images");


const DATA_FILE = path.join(process.cwd(), "products.json");


async function readProducts() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    return JSON.parse(raw) as any[];
  } catch {
    return [];
  }
}


app.get("/", (req, res) => {
  res.json({ message: "API do Dunkin MCP funcionando!" });
});


app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email && u.password === password);

  if (!user) {
    return res.status(401).json({ success: false, message: "Credenciais inválidas" });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET as string,
    { expiresIn: "24h" }
  );

  return res.json({
    success: true,
    message: "Login realizado com sucesso!",
    token,
  });
});


app.get("/products", async (req, res) => {
  const products = await readProducts();
  const updatedProducts = products.map((p) => ({
    ...p,
    image: `${req.protocol}://${req.get("host")}/images/${p.image || "default.png"}`
  }));
  res.json(updatedProducts);
});


app.get("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const products = await readProducts();
  const product = products.find((p) => p.id === id);

  if (!product) {
    return res.status(404).json({ message: "Produto não encontrado" });
  }

  const updatedProduct = {
    ...product,
    image: `${req.protocol}://${req.get("host")}/images/${product.image}`,
  };

  res.json(updatedProduct);
});


app.post("/api/coupons", upload.single("image"), async (req, res) => {
  try {
    const { name, description, price, discountPercent, active } = req.body;

    const products = await readProducts();

    const newProduct = {
      id: Date.now(),
      name,
      description,
      price: Number(price),
      discountPercent: Number(discountPercent),
      priceFinal: Number(price) - (Number(price) * Number(discountPercent)) / 100,
      active: active === "true",
      image: req.file ? req.file.filename : "default.png", 
    };

    products.push(newProduct);

    await fs.writeFile(DATA_FILE, JSON.stringify(products, null, 2));

    res.status(201).json(newProduct);
  } catch (err: any) {
    console.error("❌ Erro ao criar cupom:", err);
    res.status(500).json({ error: "Erro interno ao criar cupom", details: err.message });
  }
});


app.get("/images/:file", async (req, res) => {
  const file = req.params.file || "default.png";
  const filePath = path.join(IMAGES_DIR, file);

  try {
    await fs.access(filePath); 
    return res.sendFile(filePath);
  } catch {
    return res.sendFile(path.join(IMAGES_DIR, "default.png"));
  }
});

app.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Nenhum arquivo enviado" });

  res.json({
    success: true,
    filename: req.file.filename,
    url: `${req.protocol}://${req.get("host")}/images/${req.file.filename}`,
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});


app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
});
