const router = require("express").Router();
const Expense = require("../models/Expense");
const Budget = require("../models/Budget");
const { protect } = require("../middleware/auth");
const eventBus = require("../services/eventBus");
router.use(protect);

router.get("/", async (req, res, next) => {
  try {
    const { month, category, type } = req.query;
    const filter = { user: req.user._id };
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (month) {
      const start = new Date(`${month}-01T00:00:00`);
      const end = new Date(start); end.setMonth(end.getMonth() + 1);
      filter.date = { $gte: start, $lt: end };
    }
    const expenses = await Expense.find(filter).sort({ date: -1 }).limit(500);
    res.json({ expenses });
  } catch (e) { next(e); }
});
router.post("/", async (req, res, next) => {
  try {
    const { title, amount, category, type, date, note } = req.body;
    const expense = await Expense.create({ user: req.user._id, title, amount, category, type, date, note });
    eventBus.emit("expense:created", { expense });
    const io = req.app.get("io");
    io.to(req.user._id.toString()).emit("expense:updated", { message: "A transaction was added" });
    if (expense.type === "expense") {
      const month = new Date(expense.date).toISOString().slice(0, 7);
      const budget = await Budget.findOne({ user: req.user._id, month, category: "Overall" });
      if (budget) {
        const start = new Date(`${month}-01T00:00:00`), end = new Date(start);
        end.setMonth(end.getMonth() + 1);
        const rows = await Expense.aggregate([
          { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
          { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const spent = rows[0]?.total || 0;
        if (spent >= budget.limit * 0.8) {
          eventBus.emit("budget:warning", { userId: req.user._id, month, spent, limit: budget.limit });
          io.to(req.user._id.toString()).emit("budget:warning", {
            spent, limit: budget.limit, percent: Math.round(spent / budget.limit * 100)
          });
        }
      }
    }
    res.status(201).json({ expense });
  } catch (e) { next(e); }
});
router.put("/:id", async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ message: "Transaction not found" });
    req.app.get("io").to(req.user._id.toString()).emit("expense:updated", { message: "A transaction was updated" });
    res.json({ expense });
  } catch (e) { next(e); }
});
router.delete("/:id", async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ message: "Transaction not found" });
    req.app.get("io").to(req.user._id.toString()).emit("expense:updated", { message: "A transaction was deleted" });
    res.json({ message: "Transaction deleted" });
  } catch (e) { next(e); }
});
module.exports = router;
