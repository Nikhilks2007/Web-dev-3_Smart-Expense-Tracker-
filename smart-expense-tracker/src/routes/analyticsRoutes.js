const router = require("express").Router();
const Expense = require("../models/Expense");
const { protect } = require("../middleware/auth");
const { buildInsights } = require("../services/insightService");
router.use(protect);

router.get("/summary", async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00`), end = new Date(start); end.setMonth(end.getMonth() + 1);
    const rows = await Expense.aggregate([
      { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
      { $group: { _id: { category: "$category", type: "$type" }, total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);
    const byCategory = {}, totals = { income: 0, expense: 0 };
    rows.forEach(r => {
      totals[r._id.type] += r.total;
      if (r._id.type === "expense") byCategory[r._id.category] = r.total;
    });
    res.json({ month, totals, balance: totals.income - totals.expense, byCategory });
  } catch (e) { next(e); }
});
router.get("/insights", async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    res.json({ insights: await buildInsights(req.user._id, month) });
  } catch (e) { next(e); }
});
module.exports = router;
