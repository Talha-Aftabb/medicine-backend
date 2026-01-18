const db = require("../db");
const moment = require("moment");

module.exports = {
  getAnalytics: async (req, res) => {
    try {
      // Get month and year from query (optional)
      const month = parseInt(req.query.month);
      const year = parseInt(req.query.year);

      if (!month || !year) {
        return res
          .status(400)
          .json({ message: "Please provide both month and year in query" });
      }

      // Define date range
      const startDate = moment(`${year}-${month}-01`).startOf("month").toDate();
      const endDate = moment(`${year}-${month}-01`).endOf("month").toDate();

      // Fetch analytics data dynamically
      const [totalOrders, totalSalesData, newCustomers] = await Promise.all([
        db.order.count({
          where: {
            createdAt: { gte: startDate, lte: endDate },
            deleted: false,
          },
        }),

        db.order.aggregate({
          _sum: { totalAmount: true },
          where: {
            createdAt: { gte: startDate, lte: endDate },
            paymentStatus: "PAID",
            deleted: false,
          },
        }),

        db.user.count({
          where: {
            createdAt: { gte: startDate, lte: endDate },
            deleted: false,
          },
        }),
      ]);

      const totalSales = totalSalesData._sum.totalAmount || 0;

      // Check if analytics record already exists for this month/year
      const existingRecord = await db.analytics.findFirst({
        where: { month, year, deleted: false },
      });

      let analytics;
      if (existingRecord) {
        analytics = await db.analytics.update({
          where: { id: existingRecord.id },
          data: { totalSales, totalOrders, newCustomers },
        });
      } else {
        analytics = await db.analytics.create({
          data: { month, year, totalSales, totalOrders, newCustomers },
        });
      }

      return res.status(200).json({
        message: `Analytics for ${moment(startDate).format(
          "MMMM YYYY"
        )} calculated successfully`,
        analytics,
      });
    } catch (error) {
      console.error("Error generating analytics:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },
};
