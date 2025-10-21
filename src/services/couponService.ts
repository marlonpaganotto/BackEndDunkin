import { promises as fs } from "fs";
import path from "path";

const filePath = path.join(process.cwd(), "products.json");
const DEFAULT_IMAGE = "default.png";

export interface Coupon {
  id: number;
  name: string;
  description: string;
  category: string;
  unit: string;
  price: number;        
  discountPercent: number;
  priceFinal: number;     
  active: boolean;
  image: string;
}

async function readCoupons(): Promise<Coupon[]> {
  try {
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data) as Coupon[];
  } catch {
    return []; 
  }
}

async function writeCoupons(coupons: Coupon[]): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(coupons, null, 2), "utf-8");
}

function calcPrice(price: number, discountPercent: number): number {
  return Math.round(price * (1 - discountPercent / 100) * 100) / 100;
}

export async function createCoupon(couponData: Partial<Coupon>): Promise<Coupon> {
  const coupons = await readCoupons();
  const price = couponData.price ?? 0;
  const discountPercent = couponData.discountPercent ?? 0;

  const newId = coupons.length ? Math.max(...coupons.map(c => c.id)) + 1 : 1;

  const coupon: Coupon = {
    id: newId,
    name: couponData.name ?? "Sem nome",
    description: couponData.description ?? "",
    category: couponData.category ?? "Geral",
    unit: couponData.unit ?? "Unidade",
    price,
    discountPercent,
    priceFinal: calcPrice(price, discountPercent),
    active: couponData.active ?? true,
    image: couponData.image && couponData.image.trim() !== "" 
      ? couponData.image 
      : DEFAULT_IMAGE,  
  };

  coupons.push(coupon);
  await writeCoupons(coupons);

  return coupon;
}

