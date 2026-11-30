const router = require("express").Router();
const User = require("../models/User");
const Expense = require("../models/Expense");
const { protect, allowRoles } = require("../middleware/auth");
router.use(protect, allowRoles("admin"));
router.get("/overview", async (req, res, next) => {
  try {
    const [users, transactions, volume] = await Promise.all([
      User.countDocuments(),
      Expense.countDocuments(),
      Expense.aggregate([{ $match: { type: "expense" } }, { $group: { _id: null, total: { $sum: "$amount" } } }])
    ]);
    res.json({ users, transactions, trackedExpenses: volume[0]?.total || 0 });
  } catch (e) { next(e); }
});
module.exports = router;
