const EventEmitter = require("events");
class AppEventBus extends EventEmitter {}
const eventBus = new AppEventBus();
eventBus.on("expense:created", ({ expense }) => {
  console.log(`[EventEmitter] New ${expense.type}: ${expense.title} (₹${expense.amount})`);
});
eventBus.on("budget:warning", ({ userId, month, spent, limit }) => {
  console.log(`[EventEmitter] Budget warning for ${userId}: ₹${spent}/₹${limit} in ${month}`);
});
module.exports = eventBus;
