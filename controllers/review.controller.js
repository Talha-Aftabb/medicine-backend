const db = require("../db");

module.exports = {
  createReview: async (req, res) => {
    try {
      const { rating, comment, userId, medicineId } = req.body;
      const ipAddress = (
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress ||
        ""
      )
        .split(",")[0]
        .trim();

      if (!rating || !comment || !userId || !medicineId)
        return res.status(400).json({
          message: "rating, comment, userId, and medicineId are required",
        });

      // Verify if medicine exists
      const medicine = await db.medicine.findFirst({
        where: { id: medicineId, deleted: false },
      });

      if (!medicine)
        return res.status(404).json({ message: "Medicine not found" });

      // Create Review
      const review = await db.review.create({
        data: {
          rating: parseInt(rating),
          comment,
          userId,
          medicineId,
          ipAddress,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          medicine: { select: { id: true, name: true } },
        },
      });

      return res
        .status(201)
        .json({ message: "Review created successfully", review });
    } catch (error) {
      console.error("Error creating review:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getReviews: async (req, res) => {
    try {
      const skip = parseInt(req.query.skip ?? "0", 10);
      const take = parseInt(req.query.take ?? "10", 10);
      const search = req.query.search;

      const where = {
        deleted: false,
        ...(search && {
          OR: [
            { comment: { contains: search, mode: "insensitive" } },
            { user: { name: { contains: search, mode: "insensitive" } } },
          ],
        }),
      };

      const count = await db.review.count({ where });

      const reviews = await db.review.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: {
          user: { select: { id: true, name: true, email: true } },
          medicine: { select: { id: true, name: true } },
        },
      });

      return res.status(200).json({
        reviews,
        count,
        nextFrom: count > skip + take ? skip + take : false,
      });
    } catch (error) {
      console.error("Error fetching reviews:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getReviewById: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id)
        return res.status(400).json({ message: "Review ID is required" });

      const review = await db.review.findFirst({
        where: { id, deleted: false },
        include: {
          user: { select: { id: true, name: true, email: true } },
          medicine: { select: { id: true, name: true } },
        },
      });

      if (!review) return res.status(404).json({ message: "Review not found" });

      return res.status(200).json(review);
    } catch (error) {
      console.error("Error fetching review:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateReview: async (req, res) => {
    try {
      const { id } = req.params;
      const { rating, comment } = req.body;

      if (!id)
        return res.status(400).json({ message: "Review ID is required" });

      const existing = await db.review.findUnique({
        where: { id, deleted: false },
      });
      if (!existing)
        return res.status(404).json({ message: "Review not found" });

      await db.review.update({
        where: { id, deleted: false },
        data: {
          rating: rating ? parseInt(rating) : existing.rating,
          comment: comment || existing.comment,
        },
      });

      return res.status(200).json({ message: "Review updated successfully" });
    } catch (error) {
      console.error("Error updating review:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  deleteReview: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id)
        return res.status(400).json({ message: "Review ID is required" });

      const existing = await db.review.findUnique({
        where: { id, deleted: false },
      });
      if (!existing)
        return res.status(404).json({ message: "Review not found" });

      await db.review.update({
        where: { id, deleted: false },
        data: { deleted: true },
      });

      return res.status(200).json({ message: "Review deleted successfully" });
    } catch (error) {
      console.error("Error deleting review:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },
};
