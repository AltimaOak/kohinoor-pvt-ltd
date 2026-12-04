 "use server";

import fs from "fs/promises";
import path from "path";
import { cookies, headers } from "next/headers";
import { sendSellerOrderNotification } from "./utils/emailSender";
import { sendWhatsAppMessage } from "./utils/whatsAppSender";

const DB_PATH = path.join(process.cwd(), "src", "data", "db.json");
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

// Password hashing is not strictly required for local default, but env password or fallback
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "kohinoor-admin";
const SESSION_COOKIE_NAME = "admin_session";
const SESSION_TOKEN = "authenticated-admin-session-token";

// Twilio WhatsApp Integration Helper
async function sendTwilioWhatsApp(to: string, message: string): Promise<{ success: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_NUMBER || "whatsapp:+14155238886";

  if (!accountSid || !authToken || accountSid.startsWith("ACXXXXXX")) {
    console.log("[TWILIO GATEWAY] Credentials missing or placeholder. Running in simulated console mode.");
    return { success: false, error: "Twilio credentials missing or not configured." };
  }

  const cleanTo = to.replace(/[^0-9]/g, "");
  // Prepend country code 91 if phone is 10 digits
  const formattedTo = cleanTo.length === 10 ? `91${cleanTo}` : cleanTo;

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

    const params = new URLSearchParams();
    params.append("To", `whatsapp:+${formattedTo}`);
    params.append("From", from.startsWith("whatsapp:") ? from : `whatsapp:${from}`);
    params.append("Body", message);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await response.json();
    if (response.ok) {
      console.log(`[TWILIO SUCCESS] Real WhatsApp receipt sent to +${formattedTo}. SID: ${data.sid}`);
      return { success: true, sid: data.sid };
    } else {
      console.error(`[TWILIO GATEWAY FAILURE] Failed to send WhatsApp message: ${data.message}`);
      return { success: false, error: data.message };
    }
  } catch (err) {
    console.error("[TWILIO CONNECTION ERROR] Failed to connect to Twilio API:", err);
    return { success: false, error: "Failed to connect to Twilio API service." };
  }
}

export interface EventItem {
  id: string;
  title: string;
  desc: string;
  iconName: string;
  imageSrc?: string;
  images?: string[];
  highlights?: string[];
}

export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  features: string[];
  iconName: string;
  glowColor: string;
}

export interface PhotoItem {
  id: string;
  title: string;
  category: "exterior" | "interior" | "lounge" | "amenities";
  categoryLabel: string;
  src: string;
  description: string;
}

export interface ManagerItem {
  id: string;
  name: string;
  role: string;
  category: string;
  phone: string;
  email: string;
  colorTheme: string;
}

export interface ContactsData {
  siteAddress: string;
  siteAddressMapLink: string;
  managers: ManagerItem[];
}

export interface DoctorItem {
  id: string;
  name: string;
  specialty: string;
  schedule: string;
  phone?: string;
  email?: string;
  avatarColor: string;
  bookingLink?: string;
}

export interface BookingItem {
  id: string;
  doctorId: string;
  doctorName: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  date: string;
  time: string;
  message: string;
  createdAt: string;
}

export interface PlantItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageSrc: string;
  quantity: number;
}

export interface PlantOrder {
  id: string;
  plantId: string;
  plantName: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  quantity: number;
  totalPrice: number;
  deliveryMethod: "pickup" | "delivery";
  officeUnit?: string;
  status: "pending" | "completed";
  createdAt: string;
}

export interface NurserySchema {
  description: string;
  location: string;
  timing: string;
  contact: string;
  plants: PlantItem[];
  orders: PlantOrder[];
}

export interface CafeMenuItem {
  id: string;
  name: string;
  category: "Drinks" | "Breakfast" | "Lunch";
  description: string;
  price: number;
  imageSrc: string;
  quantity: number;
}

export interface CafeOrder {
  id: string;
  items: {
    itemId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  totalPrice: number;
  userName: string;
  userEmail: string;
  userPhone: string;
  status: "pending" | "completed";
  createdAt: string;
}

export interface CafeteriaSchema {
  description: string;
  location: string;
  timing: string;
  contact: string;
  menu: CafeMenuItem[];
  orders: CafeOrder[];
}

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceType: "Nursery" | "Cafeteria";
  items: OrderItem[];
  amount: number;
  transactionId: string;
  paymentStatus: "pending" | "completed" | "failed";
  receiptNumber: string;
  createdAt: string;
  orderStatus?: "placed" | "preparing" | "ready" | "completed";
}

export interface HealthCheckupCard {
  societyName: string;
  availabilityText: string;
  frequencyText: string;
  daysText: string;
  timingsText: string;
  bookingLink: string;
  footerText: string;
  doctorName?: string;
}

export interface DatabaseSchema {
  events: EventItem[];
  services: ServiceItem[];
  photos: PhotoItem[];
  contacts: ContactsData;
  doctors?: DoctorItem[];
  bookings?: BookingItem[];
  nursery?: NurserySchema;
  cafeteria?: CafeteriaSchema;
  orders?: Order[];
  healthCheckupCard?: HealthCheckupCard;
}

// Ensure database file exists
async function ensureDbExists() {
  try {
    await fs.access(DB_PATH);
  } catch {
    // If db.json doesn't exist, create it with empty structure
    const initialData: DatabaseSchema = {
      events: [],
      services: [],
      photos: [],
      contacts: {
        siteAddress: "",
        siteAddressMapLink: "",
        managers: [],
      },
      doctors: [],
      bookings: [],
      nursery: {
        description: "Lush green oasis within the Kohinoor complex offering a wide selection of indoor and outdoor plants to brighten your workspace and improve air quality.",
        location: "Ground Floor, Tower B Plaza Area",
        timing: "9:00 AM - 6:00 PM (Monday - Saturday)",
        contact: "+91 8657902809",
        plants: [
          {
            id: "plant-snake",
            name: "Snake Plant (Sansevieria)",
            description: "A popular low-maintenance indoor plant known for its air-purifying qualities and structural beauty.",
            price: 250,
            imageSrc: "/images/snake_plant.png",
            quantity: 20
          },
          {
            id: "plant-areca",
            name: "Areca Palm",
            description: "Beautiful feathery fronds that add a tropical touch to corporate cabins and lobbies.",
            price: 350,
            imageSrc: "/images/areca_palm.png",
            quantity: 15
          },
          {
            id: "plant-peace",
            name: "Peace Lily",
            description: "Features dark green leaves and brilliant white spathes, ideal for low-light office desks.",
            price: 180,
            imageSrc: "/images/peace_lily.png",
            quantity: 10
          }
        ],
        orders: []
      },
      cafeteria: {
        description: "Premium corporate cafeteria offering freshly brewed hot beverages, delicious breakfast selections, and corporate lunch thalis.",
        location: "Ground Floor, Tower A Plaza Area",
        timing: "8:00 AM - 8:30 PM (Monday - Saturday)",
        contact: "+91 8657902811",
        menu: [
          {
            id: "cafe-coffee",
            name: "Cappuccino / Filter Coffee",
            category: "Drinks",
            description: "Freshly brewed premium espresso with textured milk, or authentic South Indian filter coffee.",
            price: 80,
            imageSrc: "/images/coffee.png",
            quantity: 100
          },
          {
            id: "cafe-tea",
            name: "Adrak Masala Chai",
            category: "Drinks",
            description: "Traditional hot tea brewed with fresh ginger, cardamom, and premium tea leaves.",
            price: 50,
            imageSrc: "/images/tea.png",
            quantity: 100
          },
          {
            id: "cafe-sandwich",
            name: "Classic Club Sandwich",
            category: "Breakfast",
            description: "Triple-layered toasted bread with crisp veggies, cheese, and seasoned herb spread.",
            price: 120,
            imageSrc: "/images/sandwich.png",
            quantity: 50
          },
          {
            id: "cafe-poha",
            name: "Indori Kanda Poha",
            category: "Breakfast",
            description: "Flattened rice tempered with mustard, curry leaves, roasted peanuts, onion, and topped with sev.",
            price: 70,
            imageSrc: "/images/poha.png",
            quantity: 60
          },
          {
            id: "cafe-thali",
            name: "Executive Veg Thali",
            category: "Lunch",
            description: "A premium lunch containing Paneer Subzi, Dal Tadka, Seasonal Dry Veg, Roti, Rice, Papad, Raita, and Sweet.",
            price: 220,
            imageSrc: "/images/thali.png",
            quantity: 40
          },
          {
            id: "cafe-friedrice",
            name: "Schezwan Veg Fried Rice",
            category: "Lunch",
            description: "Spicy wok-tossed long grain rice with finely chopped farm-fresh vegetables and Schezwan sauce.",
            price: 150,
            imageSrc: "/images/friedrice.png",
            quantity: 50
          }
        ],
        orders: []
      },
      healthCheckupCard: {
        societyName: "Kohinoor City Office Towers Industrial Estate and Premises Co-op Society Ltd",
        availabilityText: "DOCTOR",
        frequencyText: "EVERY MONTH",
        daysText: "2ND & 4TH WEDNESDAY",
        timingsText: "12.00 pm - 02.00 pm",
        bookingLink: "https://docs.google.com/forms/d/e/1FAIpQLSfjv_Ie_0LPzeMBiFArfdcsh6bJG2raICoITfB3Ca02oCIMtQ/viewform",
        footerText: "Your health is our priority",
        doctorName: "Dr. Reshma Nikam"
      }
    };
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(initialData, null, 2), "utf-8");
  }
}

// Get raw DB contents
export async function getDb(): Promise<DatabaseSchema> {
  await ensureDbExists();
  try {
    const data = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(data) as DatabaseSchema;

    // Auto-migrate if nursery is missing
    if (!db.nursery) {
      db.nursery = {
        description: "Lush green oasis within the Kohinoor complex offering a wide selection of indoor and outdoor plants to brighten your workspace and improve air quality.",
        location: "Ground Floor, Tower B Plaza Area",
        timing: "9:00 AM - 6:00 PM (Monday - Saturday)",
        contact: "+91 8657902809",
        plants: [
          {
            id: "plant-snake",
            name: "Snake Plant (Sansevieria)",
            description: "A popular low-maintenance indoor plant known for its air-purifying qualities and structural beauty.",
            price: 250,
            imageSrc: "/images/snake_plant.png",
            quantity: 20
          },
          {
            id: "plant-areca",
            name: "Areca Palm",
            description: "Beautiful feathery fronds that add a tropical touch to corporate cabins and lobbies.",
            price: 350,
            imageSrc: "/images/areca_palm.png",
            quantity: 15
          },
          {
            id: "plant-peace",
            name: "Peace Lily",
            description: "Features dark green leaves and brilliant white spathes, ideal for low-light office desks.",
            price: 180,
            imageSrc: "/images/peace_lily.png",
            quantity: 10
          }
        ],
        orders: []
      };
      await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    }

    // Auto-migrate if cafeteria is missing
    if (!db.cafeteria) {
      db.cafeteria = {
        description: "Premium corporate cafeteria offering freshly brewed hot beverages, delicious breakfast selections, and corporate lunch thalis.",
        location: "Ground Floor, Tower A Plaza Area",
        timing: "8:00 AM - 8:30 PM (Monday - Saturday)",
        contact: "+91 8657902811",
        menu: [
          {
            id: "cafe-coffee",
            name: "Cappuccino / Filter Coffee",
            category: "Drinks",
            description: "Freshly brewed premium espresso with textured milk, or authentic South Indian filter coffee.",
            price: 80,
            imageSrc: "/images/coffee.png",
            quantity: 100
          },
          {
            id: "cafe-tea",
            name: "Adrak Masala Chai",
            category: "Drinks",
            description: "Traditional hot tea brewed with fresh ginger, cardamom, and premium tea leaves.",
            price: 50,
            imageSrc: "/images/tea.png",
            quantity: 100
          },
          {
            id: "cafe-sandwich",
            name: "Classic Club Sandwich",
            category: "Breakfast",
            description: "Triple-layered toasted bread with crisp veggies, cheese, and seasoned herb spread.",
            price: 120,
            imageSrc: "/images/sandwich.png",
            quantity: 50
          },
          {
            id: "cafe-poha",
            name: "Indori Kanda Poha",
            category: "Breakfast",
            description: "Flattened rice tempered with mustard, curry leaves, roasted peanuts, onion, and topped with sev.",
            price: 70,
            imageSrc: "/images/poha.png",
            quantity: 60
          },
          {
            id: "cafe-thali",
            name: "Executive Veg Thali",
            category: "Lunch",
            description: "A premium lunch containing Paneer Subzi, Dal Tadka, Seasonal Dry Veg, Roti, Rice, Papad, Raita, and Sweet.",
            price: 220,
            imageSrc: "/images/thali.png",
            quantity: 40
          },
          {
            id: "cafe-friedrice",
            name: "Schezwan Veg Fried Rice",
            category: "Lunch",
            description: "Spicy wok-tossed long grain rice with finely chopped farm-fresh vegetables and Schezwan sauce.",
            price: 150,
            imageSrc: "/images/friedrice.png",
            quantity: 50
          }
        ],
        orders: []
      };
      await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    }

    // Auto-migrate if orders are missing
    let hasUpdates = false;
    if (!db.orders) {
      db.orders = [];
      hasUpdates = true;
    }

    if (!db.healthCheckupCard) {
      db.healthCheckupCard = {
        societyName: "Kohinoor City Office Towers Industrial Estate and Premises Co-op Society Ltd",
        availabilityText: "DOCTOR",
        frequencyText: "EVERY MONTH",
        daysText: "2ND & 4TH WEDNESDAY",
        timingsText: "12.00 pm - 02.00 pm",
        bookingLink: "https://docs.google.com/forms/d/e/1FAIpQLSfjv_Ie_0LPzeMBiFArfdcsh6bJG2raICoITfB3Ca02oCIMtQ/viewform",
        footerText: "Your health is our priority",
        doctorName: "Dr. Reshma Nikam"
      };
      hasUpdates = true;
    } else if (db.healthCheckupCard && !db.healthCheckupCard.hasOwnProperty("doctorName")) {
      db.healthCheckupCard.doctorName = "Dr. Reshma Nikam";
      hasUpdates = true;
    }

    if (hasUpdates) {
      await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    }

    return db;
  } catch (error) {
    console.error("Error reading database:", error);
    throw new Error("Failed to read database");
  }
}

// Check authentication status
export async function checkAuth(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_COOKIE_NAME);
  return session?.value === SESSION_TOKEN;
}

// Update DB contents (authenticated)
export async function updateDb(data: DatabaseSchema): Promise<{ success: boolean; error?: string }> {
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) {
    return { success: false, error: "Unauthorized access" };
  }

  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
    return { success: true };
  } catch (error) {
    console.error("Error writing database:", error);
    return { success: false, error: "Failed to write data to database" };
  }
}

// Admin login action
export async function loginAction(password: string): Promise<{ success: boolean; error?: string }> {
  if (password === ADMIN_PASSWORD) {
    const cookieStore = await cookies();
    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: SESSION_TOKEN,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24, // 1 day
    });
    return { success: true };
  }
  return { success: false, error: "Incorrect password" };
}

// Admin logout action
export async function logoutAction(): Promise<{ success: boolean }> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return { success: true };
}

// Admin photo upload action
export async function uploadPhotoAction(formData: FormData): Promise<{ success: boolean; url?: string; error?: string }> {
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) {
    return { success: false, error: "Unauthorized access" };
  }

  const file = formData.get("file") as File;
  if (!file) {
    return { success: false, error: "No file provided" };
  }

  // Verify file is an image
  if (!file.type.startsWith("image/")) {
    return { success: false, error: "Uploaded file must be an image" };
  }

  try {
    // Ensure uploads directory exists
    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    // Generate unique file name
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filename = `${timestamp}_${safeName}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    // Write file to disk
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(filePath, buffer);

    return {
      success: true,
      url: `/uploads/${filename}`,
    };
  } catch (error) {
    console.error("Error during file upload:", error);
    return { success: false, error: "Failed to save uploaded file" };
  }
}

// Appointment Booking server action
export async function bookAppointmentAction(booking: Omit<BookingItem, "id" | "createdAt">): Promise<{ success: boolean; error?: string }> {
  try {
    const db = await getDb();
    const newBooking: BookingItem = {
      ...booking,
      id: `bk-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    if (!db.bookings) {
      db.bookings = [];
    }
    db.bookings.push(newBooking);
    
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    
    const doctor = db.doctors?.find(d => d.id === booking.doctorId);
    const doctorEmail = doctor ? doctor.email : "clinic@kohinoorcommercial2.in";
    
    // Simulate sending email to doctor, both building managers & occupant
    console.log(`\n========================================`);
    console.log(`[EMAIL DISPATCH] Outgoing Mail`);
    console.log(`To Doctor: ${booking.doctorName} <${doctorEmail}>`);
    console.log(`To Property Manager: Devendra Sali <devendra.sali@kohinoorcommercial2.in>`);
    console.log(`To Security Manager: Roshan Patil <roshan.patil@kohinoorcommercial2.in>`);
    console.log(`Cc Occupant: ${booking.userName} <${booking.userEmail}>`);
    console.log(`Subject: Confirmed Appointment Request - ${booking.userName}`);
    console.log(`Body:\nDear Doctor and Managers,\n\nYou have a new medical appointment scheduled.\n\nDetails:\n- Occupant: ${booking.userName}\n- Phone: ${booking.userPhone}\n- Email: ${booking.userEmail}\n- Date: ${booking.date}\n- Time: ${booking.time}\n- Reason/Notes: ${booking.message}\n\nThis is a system-generated request dispatched via the Kohinoor Services Hub.`);
    console.log(`========================================\n`);

    return { success: true };
  } catch (error) {
    console.error("Error creating appointment:", error);
    return { success: false, error: "Failed to submit booking" };
  }
}

// Plant purchase server action
export async function buyPlantAction(order: Omit<PlantOrder, "id" | "createdAt" | "status">): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const db = await getDb();
  if (!db.nursery) return { success: false, error: "Nursery module is not initialized." };
  const plant = db.nursery.plants.find(p => p.id === order.plantId);
  if (!plant) return { success: false, error: "Plant not found in our catalog." };
  if (plant.quantity < order.quantity) return { success: false, error: `Insufficient stock. Only ${plant.quantity} items available.` };
  plant.quantity -= order.quantity;
  const orderId = `ord-${Date.now()}`;
  db.nursery.orders.push({ ...order, id: orderId, status: "pending", createdAt: new Date().toISOString() });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  return { success: true, orderId };
}

// Cafeteria purchase server action
export async function buyCafeteriaAction(order: Omit<CafeOrder, "id" | "createdAt" | "status">): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const db = await getDb();
  if (!db.cafeteria) return { success: false, error: "Cafeteria module is not initialized." };
  for (const orderItem of order.items) {
    const item = db.cafeteria.menu.find(m => m.id === orderItem.itemId);
    if (!item) return { success: false, error: `Menu item ${orderItem.name} not found.` };
    if (item.quantity < orderItem.quantity) return { success: false, error: `Insufficient stock for ${orderItem.name}.` };
  }
  for (const orderItem of order.items) {
    const item = db.cafeteria.menu.find(m => m.id === orderItem.itemId)!;
    item.quantity -= orderItem.quantity;
  }
  const orderId = `cafe-${Date.now()}`;
  db.cafeteria.orders.push({ ...order, id: orderId, status: "pending", createdAt: new Date().toISOString() });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  return { success: true, orderId };
}

export async function generateUniqueReceiptNumber(serviceType: "Nursery" | "Cafeteria"): Promise<string> {
  const db = await getDb();
  const today = new Date();
  
  // Format current date as YYYYMMDD in Indian timezone
  const formatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(today);
  const year = parts.find(p => p.type === "year")?.value || "2026";
  const month = parts.find(p => p.type === "month")?.value || "06";
  const day = parts.find(p => p.type === "day")?.value || "15";
  const dateStr = `${year}${month}${day}`;

  const prefix = serviceType === "Nursery" ? "KOH-NUR" : "KOH-CAF";
  const searchPattern = `${prefix}-${dateStr}-`;

  // Find the highest sequence number for this date
  const matches = (db.orders || [])
    .filter(o => o.receiptNumber.startsWith(searchPattern))
    .map(o => {
      const parts = o.receiptNumber.split("-");
      const seqStr = parts[parts.length - 1];
      return parseInt(seqStr) || 0;
    });

  const nextSeq = matches.length > 0 ? Math.max(...matches) + 1 : 1;
  const seqStr = String(nextSeq).padStart(5, "0");

  return `${searchPattern}${seqStr}`;
}

export async function verifyRazorpayPaymentAction({
  razorpay_payment_id,
  razorpay_order_id,
  razorpay_signature,
  checkoutData,
}: {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
  checkoutData: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    serviceType: "Nursery" | "Cafeteria";
    items: { itemId: string; name: string; price: number; quantity: number }[];
    amount: number;
    paymentMethod?: string;
  };
}): Promise<{ success: boolean; orderId?: string; receiptNumber?: string; error?: string }> {
  try {
    const isMock = !process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET.startsWith("your_");
    let verified = false;
    if (isMock) {
      verified = razorpay_payment_id.startsWith("pay_") && razorpay_order_id.startsWith("order_");
    } else {
      const crypto = await import("crypto");
      const secret = process.env.RAZORPAY_KEY_SECRET!;
      const generatedSignature = crypto.createHmac("sha256", secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
      verified = generatedSignature === razorpay_signature;
    }
    if (!verified) return { success: false, error: "Payment verification failed. Invalid signature." };

    const db = await getDb();
    if (checkoutData.serviceType === "Nursery") {
      if (!db.nursery) return { success: false, error: "Nursery service unavailable." };
      for (const item of checkoutData.items) {
        const plant = db.nursery.plants.find(p => p.id === item.itemId);
        if (!plant) return { success: false, error: `Plant ${item.name} not found.` };
        if (plant.quantity < item.quantity) return { success: false, error: `Insufficient stock for ${item.name}.` };
      }
      for (const item of checkoutData.items) {
        const plant = db.nursery.plants.find(p => p.id === item.itemId)!;
        plant.quantity -= item.quantity;
      }
    } else {
      if (!db.cafeteria) return { success: false, error: "Cafeteria service unavailable." };
      for (const item of checkoutData.items) {
        const menuItem = db.cafeteria.menu.find(m => m.id === item.itemId);
        if (!menuItem) return { success: false, error: `Menu item ${item.name} not found.` };
        if (menuItem.quantity < item.quantity) return { success: false, error: `Insufficient stock for ${item.name}.` };
      }
      for (const item of checkoutData.items) {
        const menuItem = db.cafeteria.menu.find(m => m.id === item.itemId)!;
        menuItem.quantity -= item.quantity;
      }
    }

    if (!db.orders) db.orders = [];
    const duplicate = db.orders.find(o => o.transactionId === razorpay_payment_id);
    if (duplicate) return { success: true, orderId: duplicate.orderId, receiptNumber: duplicate.receiptNumber };

    const receiptNumber = await generateUniqueReceiptNumber(checkoutData.serviceType);
    const newOrder: Order = {
      orderId: razorpay_order_id,
      customerName: checkoutData.customerName,
      customerEmail: checkoutData.customerEmail,
      customerPhone: checkoutData.customerPhone,
      serviceType: checkoutData.serviceType,
      items: checkoutData.items,
      amount: checkoutData.amount,
      transactionId: razorpay_payment_id,
      paymentStatus: "completed",
      receiptNumber,
      createdAt: new Date().toISOString(),
      orderStatus: "placed",
    };
    db.orders.push(newOrder);
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");

    return { success: true, orderId: newOrder.orderId, receiptNumber };
  } catch (err: any) {
    console.error("[PAYMENT VERIFICATION ERROR] Failed:", err);
    return { success: false, error: err.message || "An unexpected error occurred during verification." };
  }
}

export async function getOrderStatusAction(receiptNumber: string): Promise<{ success: boolean; status?: "placed" | "preparing" | "ready" | "completed"; error?: string }> {
  try {
    const db = await getDb();
    const order = db.orders?.find(o => o.receiptNumber === receiptNumber);
    if (!order) {
      return { success: false, error: "Order not found" };
    }
    return { success: true, status: order.orderStatus || "placed" };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to fetch order status" };
  }
}

// Update order status (Swiggy/Zomato style) and log notifications to managers and customer
export async function updateOrderStatusAction(
  receiptNumber: string,
  status: "placed" | "preparing" | "ready" | "completed"
): Promise<{ success: boolean; error?: string }> {
  try {
    const db = await getDb();
    
    // 1. Update in db.orders
    const order = db.orders?.find(o => o.receiptNumber === receiptNumber);
    if (!order) {
      return { success: false, error: "Order not found" };
    }
    order.orderStatus = status;

    // 2. Sync with legacy arrays
    if (order.serviceType === "Nursery" && db.nursery?.orders) {
      const nurseryOrder = db.nursery.orders.find(o => o.id === order.orderId);
      if (nurseryOrder) {
        nurseryOrder.status = status === "completed" ? "completed" : "pending";
      }
    } else if (order.serviceType === "Cafeteria" && db.cafeteria?.orders) {
      const cafeOrder = db.cafeteria.orders.find(o => o.id === order.orderId);
      if (cafeOrder) {
        cafeOrder.status = status === "completed" ? "completed" : "pending";
      }
    }

    // 3. Save database
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");

    // Simulate sending status update message to managers and customer
    console.log(`\n========================================`);
    console.log(`[STATUS UPDATE NOTIFICATION] Order #${order.orderId} status changed to: ${status.toUpperCase()}`);
    console.log(`To Customer: ${order.customerName} <${order.customerEmail}>`);
    console.log(`To Property Manager: Devendra Sali <devendra.sali@kohinoorcommercial2.in>`);
    console.log(`To Security Manager: Roshan Patil <roshan.patil@kohinoorcommercial2.in>`);
    console.log(`Subject: Kohinoor Facility Hub - Order status: ${status.toUpperCase()}`);
    console.log(`Body:\nDear Customer and Managers,\n\nYour order #${order.orderId} for ${order.serviceType} is now ${status.toUpperCase()}.\n\nThank you for using Kohinoor Services Hub.`);
    console.log(`========================================\n`);

    return { success: true };
  } catch (err: any) {
    console.error("Error updating order status:", err);
    return { success: false, error: err.message || "Failed to update order status" };
  }
}

