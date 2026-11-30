const router = require("express").Router();
const Budget = require("../models/Budget");
const Expense = require("../models/Expense");
const { protect } = require("../middleware/auth");
const eventBus = require("../services/eventBus");
router.use(protect);

router.get("/", async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const budgets = await Budget.find({ user: req.user._id, month });
    const start = new Date(`${month}-01T00:00:00`), end = new Date(start); end.setMonth(end.getMonth() + 1);
    const spent = await Expense.aggregate([
      { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } }
    ]);
    const overall = spent.reduce((s, x) => s + x.total, 0);
    res.json({ month, budgets, spent, overallSpent: overall });
  } catch (e) { next(e); }
});
router.post("/", async (req, res, next) => {
  try {
    const { month, category = "Overall", limit } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, month, category }, { limit },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    if (category === "Overall") {
      const start = new Date(`${month}-01T00:00:00`), end = new Date(start); end.setMonth(end.getMonth() + 1);
      const result = await Expense.aggregate([
        { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]);
      const spent = result[0]?.total || 0;
      if (spent >= limit * 0.8) {
        eventBus.emit("budget:warning", { userId: req.user._id, month, spent, limit });
        req.app.get("io").to(req.user._id.toString()).emit("budget:warning", { spent, limit, percent: Math.round(spent / limit * 100) });
      }
    }
    res.json({ budget });
  } catch (e) { next(e); }
});
router.delete("/:id", async (req, res, next) => {
  try {
    const result = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!result) return res.status(404).json({ message: "Budget not found" });
    res.json({ message: "Budget removed" });
  } catch (e) { next(e); }
});
module.exports = router;
