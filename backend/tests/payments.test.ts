import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type {
  PaymentActor,
  PaymentOrder,
  PaymentStore,
} from "../src/payments/payments.types";
process.env.NODE_ENV = "test";
process.env.STORAGE_DRIVER = "local";
process.env.JWT_SECRET = "manual-upi-test-secret-at-least-32-characters";
process.env.DATABASE_URL = "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.UPI_ID = "qa@upi";
process.env.UPI_PAYEE_NAME = "QA Studio";
const { createPaymentService } = await import(
  "../src/payments/payments.service"
);
const { createUpiUri, createUpiQr, validUpiId, upiAmount } = await import(
  "../src/payments/upi.utils"
);
const buyer: PaymentActor = {
    id: "buyer",
    email: "buyer@example.test",
    role: "CUSTOMER",
  },
  admin: PaymentActor = {
    id: "admin",
    email: "admin@example.test",
    role: "ADMIN",
  };
const ref = "123456789012";
function fixture() {
  let rows: Record<string, PaymentOrder> = {
    order: {
      id: "order",
      userId: buyer.id,
      orderNumber: "DH-QA",
      customerEmail: buyer.email,
      customerName: "QA buyer",
      pricingBreakdownJson: JSON.stringify({ total: 123.45, currency: "inr" }),
      paymentStatus: "UNPAID",
      paymentMethod: null,
      paymentIntentId: null,
    },
  };
  const audits: any[] = [],
    notifications: any[] = [];
  let queue = Promise.resolve();
  const flags = { auditError: false };
  const store: PaymentStore = {
    readOrder: async (id) => (rows[id] ? structuredClone(rows[id]) : null),
    transaction: (operation) => {
      const task = queue.then(async () => {
        const snapshot = structuredClone(rows),
          n = audits.length;
        try {
          return await operation({
            findOrder: async (id) =>
              rows[id] ? structuredClone(rows[id]) : null,
            referenceInUse: async (reference, except) =>
              Object.values(rows).some(
                (o) =>
                  o.id !== except &&
                  o.paymentIntentId === reference &&
                  (o.paymentMethod === "UPI_PENDING" ||
                    (o.paymentMethod === "UPI" &&
                      ["PAID", "REFUNDED"].includes(o.paymentStatus))),
              ),
            change: async (expected, data) => {
              const row = rows[expected.id];
              if (
                !row ||
                row.paymentStatus !== expected.paymentStatus ||
                row.paymentIntentId !== expected.paymentIntentId ||
                row.paymentMethod !== expected.paymentMethod ||
                row.pricingBreakdownJson !== expected.pricingBreakdownJson
              )
                return false;
              Object.assign(row, data);
              return true;
            },
            audit: async (actor, event, detail) => {
              if (flags.auditError) throw new Error("Audit unavailable");
              audits.push({ actor, event, detail });
            },
          });
        } catch (e) {
          rows = snapshot;
          audits.length = n;
          throw e;
        }
      });
      queue = task.then(
        () => undefined,
        () => undefined,
      );
      return task;
    },
  };
  const dependencies = {
    store,
    payeeId: "qa@upi",
    payeeName: "QA Studio",
    demo: false,
    qr: async (uri: string) => "<svg>" + uri + "</svg>",
    notifyPaid: async (order: PaymentOrder) => {
      notifications.push({ paid: order.id });
    },
    notifyRejected: async (order: PaymentOrder, note: string) => {
      notifications.push({ rejected: order.id, note });
    },
  };
  return {
    get row() {
      return rows.order;
    },
    rows: () => rows,
    audits,
    notifications,
    flags,
    dependencies,
    service: createPaymentService(dependencies),
  };
}
test("checkout uses the saved INR amount and configured recipient", async () => {
  const f = fixture();
  const d = await f.service.checkout("order", buyer);
  assert.ok("provider" in d);
  if ("provider" in d) {
    assert.equal(d.provider, "upi");
    assert.equal(d.amount, 123.45);
    const p = new URL(d.uri).searchParams;
    assert.equal(p.get("pa"), "qa@upi");
    assert.equal(p.get("pn"), "QA Studio");
    assert.equal(p.get("am"), "123.45");
    assert.equal(p.get("cu"), "INR");
    assert.equal(p.get("tr"), "order");
  }
  assert.equal(f.row.paymentStatus, "UNPAID");
  assert.equal(f.audits.length, 0);
});
test("checkout requires configured UPI recipient", async () => {
  const f = fixture();
  await assert.rejects(
    createPaymentService({ ...f.dependencies, payeeId: "" }).checkout(
      "order",
      buyer,
    ),
    /not configured/,
  );
});
test("another customer's order cannot be viewed or submitted", async () => {
  const f = fixture();
  const other = { ...buyer, id: "other" };
  await assert.rejects(f.service.checkout("order", other), /not found/);
  await assert.rejects(
    f.service.submit("order", other, { reference: ref }),
    /not found/,
  );
  assert.equal(f.audits.length, 0);
});
for (const currency of ["usd", "gbp"])
  test("foreign currency stays unchanged: " + currency, async () => {
    const f = fixture();
    f.row.pricingBreakdownJson = JSON.stringify({ total: 123.45, currency });
    await assert.rejects(f.service.checkout("order", buyer), /INR/);
    await assert.rejects(
      f.service.submit("order", buyer, { reference: ref }),
      /INR/,
    );
    assert.equal(JSON.parse(f.row.pricingBreakdownJson).currency, currency);
  });
for (const total of [0, -1, 0.001, "123.45", null])
  test("invalid payment amount is rejected: " + total, async () => {
    assert.throws(
      () => upiAmount(JSON.stringify({ total, currency: "inr" })),
      /total/,
    );
  });
test("paid checkout returns already paid and refunded checkout is rejected", async () => {
  const f = fixture();
  f.row.paymentStatus = "PAID";
  assert.deepEqual(await f.service.checkout("order", buyer), {
    alreadyPaid: true,
  });
  f.row.paymentStatus = "REFUNDED";
  await assert.rejects(f.service.checkout("order", buyer), /cannot accept/);
});
test("submitting a reference never marks the order paid", async () => {
  const f = fixture();
  assert.deepEqual(await f.service.submit("order", buyer, { reference: ref }), {
    status: "pending_review",
    reference: ref,
  });
  assert.equal(f.row.paymentStatus, "UNPAID");
  assert.equal(f.row.paymentMethod, "UPI_PENDING");
  assert.equal(f.row.paymentIntentId, ref);
  assert.equal(f.audits[0].event, "UPI_PAYMENT_SUBMITTED");
  assert.equal(f.notifications.length, 0);
});
test("client-supplied payment status and amount cannot mark the order paid", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, {
    reference: ref,
    paymentStatus: "PAID",
    amount: 1,
  } as any);
  assert.equal(f.row.paymentStatus, "UNPAID");
  assert.equal(f.audits[0].detail.amount, 123.45);
});
test("duplicate submission is idempotent", async () => {
  const f = fixture();
  await Promise.all([
    f.service.submit("order", buyer, { reference: ref }),
    f.service.submit("order", buyer, { reference: ref }),
  ]);
  assert.equal(f.audits.length, 1);
});
test("pending checkout does not return another payment QR", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  assert.deepEqual(await f.service.checkout("order", buyer), {
    pendingReview: true,
    reference: ref,
  });
});
test("pending reference cannot be replaced before review", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await assert.rejects(
    f.service.submit("order", buyer, { reference: "999999999999" }),
    /under review/,
  );
  assert.equal(f.row.paymentIntentId, ref);
});
for (const reference of ["", "123", "12345678901A", "1234567890123", null])
  test("invalid reference is rejected: " + reference, async () => {
    const f = fixture();
    await assert.rejects(
      f.service.submit("order", buyer, { reference } as any),
      /12-digit/,
    );
    assert.equal(f.audits.length, 0);
  });
test("pasted whitespace is normalized", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: "1234 5678 9012" });
  assert.equal(f.row.paymentIntentId, ref);
});
test("one reference cannot be claimed by two orders concurrently", async () => {
  const f = fixture();
  f.rows().other = { ...f.row, id: "other", orderNumber: "DH-OTHER" };
  const results = await Promise.allSettled([
    f.service.submit("order", buyer, { reference: ref }),
    f.service.submit("other", buyer, { reference: ref }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(f.audits.length, 1);
});
test("an already verified reference cannot be reused", async () => {
  const f = fixture();
  f.rows().other = {
    ...f.row,
    id: "other",
    paymentStatus: "PAID",
    paymentMethod: "UPI",
    paymentIntentId: ref,
  };
  await assert.rejects(
    f.service.submit("order", buyer, { reference: ref }),
    /another order/,
  );
});
test("only an admin can confirm or reject a reference", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  for (const action of ["CONFIRM", "REJECT"] as const)
    await assert.rejects(
      f.service.review("order", buyer, {
        reference: ref,
        action,
        fundsReceived: true,
        note: "Test",
      }),
      /Administrator/,
    );
  assert.equal(f.row.paymentStatus, "UNPAID");
});
test("confirmation requires explicit receipt verification", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await assert.rejects(
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: false,
    }),
    /exact amount/,
  );
  assert.equal(f.row.paymentStatus, "UNPAID");
});
test("admin-confirmed receipt marks the order paid and audits the reviewer", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  assert.deepEqual(
    await f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
    { status: "paid", reference: ref },
  );
  assert.equal(f.row.paymentStatus, "PAID");
  assert.equal(f.row.paymentMethod, "UPI");
  assert.equal(f.audits[1].actor.id, admin.id);
  assert.equal(f.audits[1].event, "UPI_PAYMENT_CONFIRMED");
  assert.equal(f.notifications.length, 1);
});
test("racing admin confirmations settle and notify once", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await Promise.all([
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
  ]);
  assert.equal(f.audits.length, 2);
  assert.equal(f.notifications.length, 1);
});
test("rejection leaves the order unpaid and permits corrected submission", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await f.service.review("order", admin, {
    reference: ref,
    action: "REJECT",
    note: "Reference not found in statement",
  });
  assert.equal(f.row.paymentStatus, "UNPAID");
  assert.equal(f.row.paymentMethod, "UPI_REJECTED");
  assert.equal(f.notifications[0].rejected, "order");
  await f.service.submit("order", buyer, { reference: "999999999999" });
  assert.equal(f.row.paymentMethod, "UPI_PENDING");
});
test("duplicate rejection is idempotent", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  for (let i = 0; i < 2; i++)
    await f.service.review("order", admin, {
      reference: ref,
      action: "REJECT",
      note: "Not received",
    });
  assert.equal(f.audits.length, 2);
  assert.equal(f.notifications.length, 1);
});
test("rejecting a reference requires an explanatory note", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await assert.rejects(
    f.service.review("order", admin, {
      reference: ref,
      action: "REJECT",
      note: "",
    }),
    /review note/,
  );
});
test("stale reference cannot be confirmed", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  await assert.rejects(
    f.service.review("order", admin, {
      reference: "999999999999",
      action: "CONFIRM",
      fundsReceived: true,
    }),
    /changed/,
  );
  assert.equal(f.row.paymentStatus, "UNPAID");
});
test("unsubmitted and refunded orders cannot be confirmed", async () => {
  const f = fixture();
  await assert.rejects(
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
    /pending/,
  );
  f.row.paymentStatus = "REFUNDED";
  f.row.paymentMethod = "UPI_PENDING";
  f.row.paymentIntentId = ref;
  await assert.rejects(
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
    /pending/,
  );
});
test("audit failure rolls back payment confirmation", async () => {
  const f = fixture();
  await f.service.submit("order", buyer, { reference: ref });
  f.flags.auditError = true;
  await assert.rejects(
    f.service.review("order", admin, {
      reference: ref,
      action: "CONFIRM",
      fundsReceived: true,
    }),
    /Audit/,
  );
  assert.equal(f.row.paymentStatus, "UNPAID");
  assert.equal(f.row.paymentMethod, "UPI_PENDING");
  assert.equal(f.notifications.length, 0);
});
test("unknown review action is rejected", async () => {
  const f = fixture();
  await assert.rejects(
    f.service.review("order", admin, { reference: ref, action: "PAY" } as any),
    /CONFIRM or REJECT/,
  );
});
test("UPI URI escapes names and preserves the exact amount", () => {
  const uri = createUpiUri({
    payeeId: "qa@upi",
    payeeName: "QA & Sons",
    amount: 123.45,
    orderId: "order",
    orderNumber: "DH-QA",
  });
  const p = new URL(uri).searchParams;
  assert.equal(p.get("pn"), "QA & Sons");
  assert.equal(p.get("am"), "123.45");
  assert.equal(p.get("cu"), "INR");
});
test("malformed UPI IDs and invalid QR amounts are rejected", () => {
  for (const id of ["", "bad", "qa@upi?am=1", "javascript:alert(1)"])
    assert.equal(validUpiId(id), false);
  assert.throws(
    () =>
      createUpiUri({
        payeeId: "qa@upi",
        payeeName: "QA",
        amount: 0,
        orderId: "a",
        orderNumber: "A",
      }),
    /amount/,
  );
});
test("QR is rendered locally as SVG", async () => {
  const svg = await createUpiQr("upi://pay?pa=qa%40upi&pn=QA&am=1.00&cu=INR");
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("#ffffff"));
});
test("demo payment is unavailable outside explicit demo mode", async () => {
  const f = fixture();
  await assert.rejects(f.service.demoPay("order", buyer), /unavailable/);
  assert.equal(f.row.paymentStatus, "UNPAID");
});
let server: any,
  base = "";
before(async () => {
  const { createApp } = await import("../src/app");
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  const { prisma } = await import("../src/config/prisma");
  await prisma.$disconnect();
});
test("checkout, submission and admin review endpoints require authentication", async () => {
  for (const path of [
    "/orders/order/checkout",
    "/orders/order/payments/upi/submit",
    "/admin/orders/order/payments/upi/review",
  ]) {
    const r = await fetch(base + "/api/v1" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(r.status, 401);
  }
});
test("public settings do not expose the UPI address", async () => {
  const r = await fetch(base + "/api/v1/config");
  const d = await r.json();
  assert.equal(d.paymentProvider, "upi");
  assert.equal(d.paymentMode, "manual");
  assert.equal(JSON.stringify(d).includes("qa@upi"), false);
});
test("former provider capture and webhook endpoints are not payment shortcuts", async () => {
  for (const path of ["/payments/webhook", "/orders/order/payments/capture"]) {
    const r = await fetch(base + "/api/v1" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(r.status, 404);
  }
});
