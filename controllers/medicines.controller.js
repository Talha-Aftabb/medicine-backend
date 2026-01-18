const db = require("../db");

module.exports = {
  createMedicine: async (req, res) => {
    try {
      const { name, description, price, discount, categoryId } = req.body;

      if (!name || !price || !categoryId)
        return res
          .status(400)
          .json({ message: "Name, price, and categoryId are required" });

      let discountedPrice = price;
      if (discount && discount > 0)
        discountedPrice = price - (price * discount) / 100;

      // Create Medicine
      const medicine = await db.medicine.create({
        data: {
          name,
          description,
          price: parseFloat(price),
          discount: discount ? parseFloat(discount) : 0,
          discountedPrice: Number(discountedPrice),
          categoryId,
        },
      });

      // If image uploaded
      if (req?.file) {
        const image = await db.file.create({
          data: {
            url: `/uploads/${req?.file?.filename}`,
            mimeType: req?.file?.mimetype,
            Medicine: {
              connect: { id: medicine?.id },
            },
          },
        });

        await db.medicine.update({
          where: { id: medicine?.id, deleted: false },
          data: { Image: { connect: { id: image?.id } } },
        });
      }

      const createdMedicine = await db.medicine.findUnique({
        where: { id: medicine?.id, deleted: false },
        include: { Image: true, category: true },
      });

      return res.status(201).json({
        message: "Medicine created successfully",
        medicine: createdMedicine,
      });
    } catch (error) {
      console.error("Error creating medicine:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getMedicines: async (req, res) => {
    try {
      const skip = parseInt(req.query.skip ?? "0", 10);
      const take = parseInt(req.query.take ?? "10", 10);
      const search = req.query.search;

      const where = {
        deleted: false,
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const count = await db.medicine.count({ where });
      const medicines = await db.medicine.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: {
          Image: true,
          category: { select: { id: true, name: true } },
        },
      });

      return res.status(200).json({
        medicines,
        count,
        nextFrom: count > skip + take ? skip + take : false,
      });
    } catch (error) {
      console.error("Error fetching medicines:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getMedicineById: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Medicine ID is required" });
      }

      const medicine = await db.medicine.findFirst({
        where: { id, deleted: false },
        include: { Image: true, category: true },
      });

      if (!medicine)
        return res.status(404).json({ message: "Medicine not found" });

      return res.status(200).json(medicine);
    } catch (error) {
      console.error("Error fetching medicine:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateMedicine: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description, price, discount, categoryId } = req.body;

      if (!id) {
        return res.status(400).json({ message: "Medicine ID is required" });
      }

      const existing = await db.medicine.findUnique({
        where: { id, deleted: false },
      });
      if (!existing)
        return res.status(404).json({ message: "Medicine not found" });

      let discountedPrice = price ? parseFloat(price) : existing.price;
      if (discount && discount > 0)
        discountedPrice = price - (price * discount) / 100;

      const updated = await db.medicine.update({
        where: { id, deleted: false },
        data: {
          name,
          description,
          price: price ? parseFloat(price) : undefined,
          discount: discount ? parseFloat(discount) : undefined,
          discountedPrice: Number(discountedPrice),
          categoryId,
        },
        include: { Image: true, category: true },
      });

      // If new image uploaded, replace the old one
      if (req?.file) {
        if (updated?.Image) {
          await db.file.update({
            where: { id: updated?.Image?.id },
            data: {
              url: `/uploads/${req?.file?.filename}`,
              mimeType: req?.file?.mimetype,
            },
          });
        } else {
          const newFile = await db.file.create({
            data: {
              url: `/uploads/${req?.file?.filename}`,
              mimeType: req?.file?.mimetype,
              Medicine: { connect: { id } },
            },
          });
          await db.medicine.update({
            where: { id, deleted: false },
            data: { Image: { connect: { id: newFile?.id } } },
          });
        }
      }

      return res.status(200).json({ message: "Medicine updated successfully" });
    } catch (error) {
      console.error("Error updating medicine:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  deleteMedicine: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Medicine ID is required" });
      }

      await db.medicine.update({
        where: { id, deleted: false },
        data: { deleted: true },
      });

      return res.status(200).json({ message: "Medicine deleted successfully" });
    } catch (error) {
      console.error("Error deleting medicine:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },
};
