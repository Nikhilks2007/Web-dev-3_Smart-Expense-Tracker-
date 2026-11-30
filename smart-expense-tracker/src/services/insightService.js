const Expense = require("../models/Expense");
const Budget = require("../models/Budget");

async function buildInsights(userId, month) {
  const start = new Date(`${month}-01T00:00:00`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);
  const [expenses, budget] = await Promise.all([
    Expense.find({ user: userId, type: "expense", date: { $gte: start, $lt: end } }),
    Budget.findOne({ user: userId, month, category: "Overall" })
  ]);
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const categories = {};
  expenses.forEach(item => categories[item.category] = (categories[item.category] || 0) + item.amount);
  const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const tips = [];
  if (!expenses.length) tips.push("Add a few expenses to receive personalised spending insights.");
  if (sorted[0]) {
    const share = Math.round((sorted[0][1] / (total || 1)) * 100);
    tips.push(`${sorted[0][0]} is your biggest spending category at ${share}% of this month's expenses. Review this category first.`);
    if (share > 40) tips.push(`Try reducing ${sorted[0][0].toLowerCase()} spending by 10% next month to build a saving habit.`);
  }
  if (budget && total > budget.limit) tips.push(`You are ₹${(total - budget.limit).toFixed(2)} over your monthly budget. Pause non-essential purchases.`);
  else if (budget && total >= budget.limit * 0.8) tips.push("You have used at least 80% of your monthly budget. Keep an eye on upcoming expenses.");
  else if (budget && total < budget.limit * 0.5) tips.push("You are below half of your budget so far. Keep tracking expenses consistently.");
  if (expenses.length >= 5) {
    const average = total / expenses.length;
    tips.push(`Your average expense transaction is ₹${average.toFixed(2)}. Compare small frequent purchases to find savings.`);
  }
  if (!tips.length) tips.push("Your spending looks balanced. Continue recording expenses to improve the accuracy of your insights.");
  return { month, total: Number(total.toFixed(2)), transactionCount: expenses.length, topCategory: sorted[0]?.[0] || null, tips };
}
module.exports = { buildInsights };
