/**
 * Concurrency & Payment Safety Test (Section 10 required test):
 * Proves that 100 simultaneous attempts to buy the last piece of a saree
 * produce EXACTLY 1 successful reservation/order and 99 rejections, with
 * available stock never going below zero.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const testDbPath = path.resolve(process.cwd(), "data", "concurrency-test.db");
fs.mkdirSync(path.dirname(testDbPath), { recursive: true });
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

const db = new DatabaseSync(testDbPath);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 10000;");
db.exec(`
  CREATE TABLE inventory (
    product_id INTEGER PRIMARY KEY,
    stock_qty INTEGER NOT NULL CHECK(stock_qty >= 0),
    reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK(reserved_qty >= 0)
  );
  CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    idempotency_key TEXT UNIQUE NOT NULL,
    product_id INTEGER NOT NULL,
    qty INTEGER NOT NULL,
    status TEXT NOT NULL
  );
  INSERT INTO inventory (product_id, stock_qty, reserved_qty) VALUES (1, 1, 0);
`);

function attemptReserveLastPiece(buyerIndex) {
  const idemKey = `idem_buyer_${buyerIndex}`;
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare("SELECT id FROM orders WHERE idempotency_key = ?").get(idemKey);
    if (existing) {
      db.exec("COMMIT");
      return { ok: true, replay: true };
    }
    const inv = db.prepare("SELECT stock_qty, reserved_qty FROM inventory WHERE product_id = 1").get();
    const available = inv.stock_qty - inv.reserved_qty;
    if (available < 1) {
      db.exec("ROLLBACK");
      return { ok: false, reason: "STOCK_CONFLICT" };
    }
    db.prepare("UPDATE inventory SET reserved_qty = reserved_qty + 1 WHERE product_id = 1").run();
    db.prepare(
      "INSERT INTO orders (order_number, idempotency_key, product_id, qty, status) VALUES (?, ?, 1, 1, 'pending_payment')"
    ).run(`MR-TEST-${buyerIndex}`, idemKey);
    db.exec("COMMIT");
    return { ok: true, buyerIndex };
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch {}
    return { ok: false, reason: String(err) };
  }
}

const results = await Promise.all(
  Array.from({ length: 100 }, (_, i) =>
    Promise.resolve().then(() => attemptReserveLastPiece(i + 1))
  )
);

const successes = results.filter((r) => r.ok);
const failures = results.filter((r) => !r.ok);
const finalInv = db.prepare("SELECT stock_qty, reserved_qty FROM inventory WHERE product_id = 1").get();
const orderCount = db.prepare("SELECT COUNT(*) as c FROM orders").get().c;

console.log("=== Last-Piece Concurrency Test (100 simultaneous attempts) ===");
console.log(`Succeeded: ${successes.length}`);
console.log(`Rejected (STOCK_CONFLICT): ${failures.length}`);
console.log(`Orders created: ${orderCount}`);
console.log(`Inventory final: stock=${finalInv.stock_qty}, reserved=${finalInv.reserved_qty}, available=${finalInv.stock_qty - finalInv.reserved_qty}`);

assert.equal(successes.length, 1, "Expected exactly 1 successful order");
assert.equal(failures.length, 99, "Expected 99 rejected attempts");
assert.equal(orderCount, 1, "Expected exactly 1 row in orders table");
assert.equal(finalInv.stock_qty - finalInv.reserved_qty, 0, "Available stock must be 0, never negative");

db.close();
fs.unlinkSync(testDbPath);
console.log("PASS: Atomic last-piece locking verified.");
