import nodemailer from "nodemailer";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

// send an email notification to a customer about an order event, recording the notification in the database and attempting delivery via SMTP if configured
export async function notify(
  order: any,
  eventType: string,
  subject: string,
  message: string,
) {
  const body = `${message}\n\nOrder: ${order.orderNumber}\nView your order: ${env.APP_URL}/#/orders/${order.id}`;
  const record = await prisma.emailNotification.create({
    data: {
      recipientEmail: order.customerEmail,
      orderId: order.id,
      eventType,
      subject,
      body,
    },
  });
  if (!env.SMTP_HOST) return record;
  try {
    const smtp = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
    });
    await smtp.sendMail({
      from: env.SMTP_FROM,
      to: record.recipientEmail,
      subject,
      text: body,
    });
    await prisma.emailNotification.update({
      where: { id: record.id },
      data: { deliveryStatus: "SENT" },
    });
  } catch (error) {
    console.error("[Notification]", error);
    await prisma.emailNotification.update({
      where: { id: record.id },
      data: { deliveryStatus: "FAILED" },
    });
  }
  return record;
}


// get the most recent email notifications for a specific customer by their email address, limited to the last 50 notifications
export function getCustomerNotifications(email: string) {
  return prisma.emailNotification.findMany({
    where: { recipientEmail: email },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

// get the most recent email notifications for a specific order by its ID, limited to the last 50 notifications
export function getAdminNotifications() {
  return prisma.emailNotification.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}
