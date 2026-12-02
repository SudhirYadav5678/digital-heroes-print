import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const adminHash = await bcrypt.hash("Admin123!", 10);
    const customerHash = await bcrypt.hash("Customer123!", 10);

    const org = await prisma.organization.upsert({
        where: { id: "org-peak-endurance" },
        update: {},
        create: {
            id: "org-peak-endurance",
            name: "Peak Endurance Events Ltd",
            billingEmail: "events@peakendurance.co.uk",
            vatNumber: "GB412988102",
            xeroContactId: "XERO-ORG-001",
        },
    });

    await prisma.user.upsert({
        where: { email: "admin@digitalheroes.co.in" },
        update: {},
        create: {
            id: "usr-admin-1",
            email: "admin@digitalheroes.co.in",
            passwordHash: adminHash,
            fullName: "Aarav Mehta (Print Ops Lead)",
            role: "ADMIN",
            company: "Digital Heroes Print House",
            phone: "+44 20 7946 0190",
            isActive: true,
        },
    });

    await prisma.user.upsert({
        where: { email: "customer@digitalheroes.co.in" },
        update: {},
        create: {
            id: "usr-cust-1",
            email: "customer@digitalheroes.co.in",
            passwordHash: customerHash,
            fullName: "Maya Lin",
            role: "CUSTOMER",
            company: "Peak Endurance Events Ltd",
            phone: "+44 7700 900412",
            organizationId: org.id,
            isActive: true,
        },
    });

    await prisma.user.upsert({
        where: { email: "buyer@peakendurance.co.uk" },
        update: {},
        create: {
            id: "usr-cust-2",
            email: "buyer@peakendurance.co.uk",
            passwordHash: customerHash,
            fullName: "Liam O'Connor",
            role: "CUSTOMER",
            company: "Peak Endurance Events Ltd",
            phone: "+44 7700 900881",
            organizationId: org.id,
            isActive: true,
        },
    });

    const count = await prisma.user.count();
    console.log(`Seeded Digital Heroes auth database (${count} users ready).`);
}

main()
    .catch((err) => {
        console.error("Seed error:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });