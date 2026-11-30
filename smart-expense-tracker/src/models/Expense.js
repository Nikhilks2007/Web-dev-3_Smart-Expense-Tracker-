const mongoose = require("mongoose");
const expenseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0.01 },
  category: { type: String, required: true, enum: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other"] },
  type: { type: String, enum: ["expense", "income"], default: "expense" },
  date: { type: Date, required: true, default: Date.now },
  note: { type: String, maxlength: 250, default: "" }
}, { timestamps: true });
expenseSchema.index({ user: 1, date: -1 });
module.exports = mongoose.model("Expense", expenseSchema);
