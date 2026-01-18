const db = require("../db");
const { Role } = require("@prisma/client");
const { hashingPassword } = require("../services/auth/auth.services");

module.exports = {
  getAllCustomers: async (req, res) => {
    try {
      // Pagination defaults
      const skip = parseInt(req?.query?.skip ?? "0", 10);
      const take = parseInt(req?.query?.take ?? "10", 10);
      const search = req?.query?.search;
      const role = req?.query?.role;
      const searchTerms = search?.trim().split(/\s+/).filter(Boolean);

      // ✅ Count total matching users
      const count = await db.user.count({
        where: {
          deleted: false,
          role,
          ...(search && {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }),
        },
      });

      // ✅ Fetch users (latest first)
      const users = await db.user.findMany({
        where: {
          deleted: false,
          role,
          ...(searchTerms?.length && {
            AND: searchTerms.map((term) => ({
              OR: [
                { name: { contains: term, mode: "insensitive" } },
                { email: { contains: term, mode: "insensitive" } },
              ],
            })),
          }),
        },
        orderBy: { createdAt: "desc" },
        skip,
        take,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          lastSignInIp: true,
        },
      });

      // ✅ Return paginated result
      return res.status(200).json({
        users,
        count,
        nextFrom: count > skip + take ? skip + take : false,
      });
    } catch (err) {
      console.error("Error fetching customers:", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateCustomer: async (req, res) => {
    try {
      const { id } = req?.params;
      const { name } = req?.body;

      const ipAddress = (
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress ||
        ""
      )
        .split(",")[0]
        .trim();

      if (!id) {
        return res.status(400).json({ message: "Customer ID is required" });
      }

      if (!name) {
        return res.status(400).json({ message: "Name is required" });
      }

      const existingCustomer = await db.user.findFirst({
        where: { id, role: Role.CUSTOMER, deleted: false },
      });

      if (!existingCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      const updatedUser = await db.user.update({
        where: { id },
        data: { name, lastSignInIp: ipAddress },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      return res
        .status(200)
        .json({ message: "Customer name updated successfully", updatedUser });
    } catch (err) {
      console.error("Error updating customer:", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  deleteCustomer: async (req, res) => {
    try {
      const { id } = req?.params;

      if (!id) {
        return res.status(400).json({ message: "Customer ID is required" });
      }

      const existingCustomer = await db.user.findFirst({
        where: { id, role: Role.CUSTOMER, deleted: false },
      });

      if (!existingCustomer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      await db.user.update({
        where: { id },
        data: { deleted: true },
      });

      return res.status(200).json({ message: "Customer deleted successfully" });
    } catch (err) {
      console.error("Error deleting customer:", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  adminCreateCustomer: async (req, res) => {
    try {
      const { name, email, password } = req.body;

      const ipAddress = (
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress ||
        ""
      )
        .split(",")[0]
        .trim();

      if (!name || !email || !password) {
        return res
          .status(400)
          .json({ message: "Name, email, and password are required" });
      }

      const emailExist = await db.user.findFirst({
        where: { deleted: false, email },
      });

      if (emailExist) {
        return res.status(400).json({ message: "User already exists" });
      }

      const hashedPassword = await hashingPassword({
        password: req.body.password,
      });

      const newCustomer = await db.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: Role.CUSTOMER, // force customer role
          lastSignInIp: ipAddress,
        },
      });

      return res.status(201).json({
        message: "Customer created successfully",
        user: { ...newCustomer, password: undefined },
      });
    } catch (err) {
      console.log("adminCreateCustomer error:", err.message);
      return res.status(500).json({ message: "Internal server error", err });
    }
  },
};
