const db = require("../db");

module.exports = {
  createCategory: async (req, res) => {
    try {
      const { name, description } = req.body;

      if (!name) {
        return res.status(400).json({ message: "Name is required" });
      }

      if (!description) {
        return res.status(400).json({ message: "Description is required" });
      }

      const category = await db.category.create({
        data: { name, description },
      });

      return res
        .status(201)
        .json({ message: "Category created successfully", category });
    } catch (error) {
      console.error("Error creating category:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getCategories: async (req, res) => {
    try {
      const skip = parseInt(req.query.skip ?? "0", 10);
      const take = parseInt(req.query.take ?? "10", 10);
      const search = req?.query?.search;
      const searchTerms = search?.trim().split(/\s+/).filter(Boolean);

      const count = await db.category.count({
        where: {
          deleted: false,
          ...(search && {
            OR: [{ name: { contains: search, mode: "insensitive" } }],
          }),
        },
      });

      const categories = await db.category.findMany({
        where: {
          deleted: false,
          ...(searchTerms?.length && {
            AND: searchTerms.map((term) => ({
              OR: [{ name: { contains: term, mode: "insensitive" } }],
            })),
          }),
        },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      });

      return res.status(200).json({
        categories,
        count,
        nextFrom: count > skip + take ? skip + take : false,
      });
    } catch (error) {
      console.error("Error fetching categories:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getCategoryById: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Category ID is required" });
      }

      const category = await db.category.findFirst({
        where: { id, deleted: false },
      });

      if (!category)
        return res.status(404).json({ message: "Category not found" });

      return res.status(200).json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateCategory: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      if (!id) {
        return res.status(400).json({ message: "Category ID is required" });
      }

      const category = await db.category.update({
        where: { id },
        data: { name, description },
      });

      return res
        .status(200)
        .json({ message: "Category updated successfully", category });
    } catch (error) {
      console.error("Error updating category:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  deleteCategory: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Category ID is required" });
      }

      await db.category.update({
        where: { id },
        data: { deleted: true },
      });

      return res.status(200).json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting category:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },
};
