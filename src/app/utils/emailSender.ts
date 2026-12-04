import nodemailer from "nodemailer";

export interface EmailSendResult {
  success: boolean;
  error?: string;
  previewUrl?: string; // Preview URL for Ethereal test accounts
}

interface ReceiptEmailData {
  id?: string;
  receiptNumber?: string;
  orderId?: string;
  serviceType?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  createdAt?: string;
  date?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  transactionId?: string;
  amount?: number;
  totalAmountPaid?: number;
  items?: Array<{ name: string; quantity: number; price: number }>;
}

/**
 * Returns a nodemailer transporter configured via environment variables.
 * Falls back to an Ethereal Email test account if credentials are not provided.
 */
async function getTransporter(): Promise<nodemailer.Transporter> {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true"; // true for 465, false for 587
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  // If we have custom SMTP env configuration
  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });
  }

  // Fallback: Ethereal test SMTP server
  console.log("[SMTP CONFIG] SMTP credentials missing in .env.local. Initializing Ethereal test sandbox...");
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

/**
 * Sends a notification email to the seller when a new plant purchase is placed.
 */
export async function sendSellerOrderNotification(
  order: {
    id: string;
    receiptId?: string;
    plantName: string;
    quantity: number;
    totalPrice: number;
    userName: string;
    userPhone: string;
    userEmail?: string;
  },
  sellerEmail: string
): Promise<EmailSendResult> {
  try {
    const transporter = await getTransporter();
    const fromAddress = process.env.SMTP_FROM || "Kohinoor Facilities <orders@kohinoorfacilities.com>";

    const mailOptions = {
      from: fromAddress,
      to: sellerEmail,
      subject: `[NEW NURSERY ORDER] Plant Purchase Confirmation - Order #${order.id}`,
      text: `Dear Nursery Team and Managers,

A new plant purchase order has been submitted.

Order Details:
- Order ID: ${order.id}
- Plant Name: ${order.plantName}
- Quantity: ${order.quantity}
- Total Price: ₹${order.totalPrice}

Purchaser Details:
- Name: ${order.userName}
- Contact: ${order.userPhone}
- Email: ${order.userEmail || "N/A"}

Please prepare the order for handoff. The customer will bring their email/WhatsApp confirmation to collect the plant.

Best Regards,
Kohinoor Facilities Automation System`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL SUCCESS] Seller order notification sent to ${sellerEmail}. Message ID: ${info.messageId}`);
    
    // If using Ethereal sandbox, get the test preview URL
    const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
    if (previewUrl) {
      console.log(`\n======================================================================`);
      console.log(`[EMAIL SANDBOX PREVIEW URL] View sent seller notification mail here:`);
      console.log(`${previewUrl}`);
      console.log(`======================================================================\n`);
    }

    return {
      success: true,
      previewUrl
    };
  } catch (err) {
    const error = err as Error;
    console.error(`[EMAIL ERROR] Failed to send order notification to seller ${sellerEmail}:`, error);
    return {
      success: false,
      error: error.message || "Failed to send order notification email to seller via SMTP"
    };
  }
}

export async function sendReceiptEmail(
  receipt: ReceiptEmailData,
  pdfBuffer: Buffer,
  recipientEmail: string
): Promise<EmailSendResult> {
  try {
    const transporter = await getTransporter();
    const receiptNumber = receipt.receiptNumber || receipt.id || "N/A";
    const items = receipt.items?.map(
      item => `- ${item.name} x ${item.quantity} (₹${item.price * item.quantity})`
    );
    const fromAddress = process.env.SMTP_FROM || "Kohinoor Facilities <orders@kohinoorfacilities.com>";
    const info = await transporter.sendMail({
      from: fromAddress,
      to: recipientEmail,
      subject: `Kohinoor payment receipt #${receiptNumber}`,
      text: `Dear ${receipt.customerName || "Customer"},

Thank you for your payment. Your receipt is attached.

Receipt Number: ${receiptNumber}
Order ID: ${receipt.orderId || "N/A"}
Service: ${receipt.serviceType || "N/A"}
Amount Paid: ₹${receipt.amount ?? receipt.totalAmountPaid ?? 0}
Payment Status: ${receipt.paymentStatus || "completed"}
${items?.length ? `\nItems:\n${items.join("\n")}` : ""}

Regards,
Kohinoor Facilities`,
      attachments: [
        {
          filename: `Kohinoor_Receipt_${receiptNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
    if (previewUrl) {
      console.log(`[EMAIL SANDBOX PREVIEW URL] Receipt email: ${previewUrl}`);
    }

    return { success: true, previewUrl };
  } catch (err) {
    const error = err as Error;
    console.error(`[EMAIL ERROR] Failed to send receipt to ${recipientEmail}:`, error);
    return {
      success: false,
      error: error.message || "Failed to send receipt email via SMTP",
    };
  }
}
