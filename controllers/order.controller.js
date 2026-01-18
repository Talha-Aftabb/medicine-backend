const db = require("../db");

// Mock PostNL API function (replace with real API integration)
const createPostNLShipment = async (order) => {
  // Simulate PostNL shipment creation
  const trackingNumber = "PNL" + Math.floor(Math.random() * 1000000);
  return {
    trackingNumber,
    labelUrl: `https://postnl.com/label/${trackingNumber}`,
    estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // +5 days
  };
};

module.exports = {
  createOrder: async (req, res) => {
    try {
      const { email, customerName, address, phone, orderItems } = req.body;

      if (
        !email ||
        !customerName ||
        !address ||
        !phone ||
        !orderItems?.length
      ) {
        return res.status(400).json({ message: "All fields are required" });
      }

      // Calculate total amount
      let totalAmount = 0;
      const itemsData = await Promise.all(
        orderItems.map(async (item) => {
          const medicine = await db.medicine.findUnique({
            where: { id: item.medicineId },
          });
          if (!medicine)
            throw new Error(`Medicine ${item.medicineId} not found`);
          const price = medicine.discountedPrice || medicine.price;
          const subtotal = price * item.quantity;
          totalAmount += subtotal;
          return {
            medicineId: item.medicineId,
            quantity: item.quantity,
            price,
            subtotal,
          };
        })
      );

      const orderNumber = "ORD-" + Math.floor(Math.random() * 1000000);

      const order = await db.order.create({
        data: {
          email,
          customerName,
          address,
          phone,
          totalAmount,
          orderNumber,
          orderItems: {
            create: itemsData,
          },
        },
        include: {
          orderItems: true,
        },
      });

      return res.status(201).json({ message: "Order created", order });
    } catch (error) {
      console.error("Error creating order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getOrders: async (req, res) => {
    try {
      const skip = parseInt(req.query.skip ?? "0", 10);
      const take = parseInt(req.query.take ?? "10", 10);
      const search = req.query.search;

      const where = {
        deleted: false,
        ...(req.query.status && {
          orderStatus: req.query.status,
        }),
        ...(search && {
          OR: [
            { orderNumber: { contains: search, mode: "insensitive" } },
            { customerName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { address: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const count = await db.order.count({ where });

      const orders = await db.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: {
          orderItems: {
            include: {
              medicine: {
                select: { id: true, name: true, price: true },
              },
            },
          },
          postnlShipment: true,
        },
      });

      return res.status(200).json({
        orders,
        count,
        nextFrom: count > skip + take ? skip + take : false,
      });
    } catch (error) {
      console.error("Error fetching orders:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getOrderById: async (req, res) => {
    try {
      const { id } = req.params;
      const order = await db.order.findUnique({
        where: { id },
        include: { orderItems: true, postnlShipment: true },
      });
      if (!order) return res.status(404).json({ message: "Order not found" });
      return res.status(200).json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateOrderStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { orderStatus } = req.body;

      const order = await db.order.findUnique({
        where: { id },
        include: { postnlShipment: true },
      });

      if (!order) return res.status(404).json({ message: "Order not found" });

      // Auto-set paymentStatus based on orderStatus
      let paymentStatus;
      if (orderStatus === "WAITING_PAYMENT") {
        paymentStatus = "WAITING_PAYMENT";
      } else {
        paymentStatus = "PAID"; // SENDING or COMPLETE = paid
      }

      const data = { orderStatus, paymentStatus };

      // Create PostNL shipment ONLY when moving to SENDING and shipment doesn't exist
      if (
        orderStatus === "SENDING" &&
        !order.postnlShipment &&
        paymentStatus === "PAID"
      ) {
        const shipment = await createPostNLShipment(order);
        data.postnlShipment = {
          create: shipment,
        };
      }

      const updatedOrder = await db.order.update({
        where: { id },
        data,
        include: { postnlShipment: true },
      });

      return res.status(200).json({
        message: "Order updated",
        updatedOrder,
      });
    } catch (error) {
      console.error("Error updating order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  deleteOrder: async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Order ID is required" });
      }

      const existing = await db.order.findFirst({
        where: { id, deleted: false },
        include: { orderItems: true, postnlShipment: true },
      });

      if (!existing)
        return res.status(404).json({ message: "Order not found" });

      if (existing.orderStatus !== "WAITING_PAYMENT")
        return res
          .status(400)
          .json({ message: "Cannot delete shipped/completed order" });

      // Soft delete child records first
      await db.orderItem.updateMany({
        where: { orderId: id, deleted: false },
        data: { deleted: true },
      });

      await db.postNLShipment.updateMany({
        where: { orderId: id, deleted: false },
        data: { deleted: true },
      });

      const order = await db.order.update({
        where: { id },
        data: { deleted: true },
      });

      return res.status(200).json({
        message: "Order deleted successfully",
        order,
      });
    } catch (error) {
      console.error("Error deleting order:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  getOrderSummary: async (req, res) => {
    try {
      // Count orders by status
      const allStatuses = [
        "WAITING_PAYMENT",
        "SENDING",
        "COMPLETE",
        "CANCELLED",
      ];

      const counts = {};

      for (const status of allStatuses) {
        counts[status] = await db.order.count({
          where: { orderStatus: status, deleted: false },
        });
      }

      // Total orders
      const totalOrders = await db.order.count({ where: { deleted: false } });

      return res.status(200).json({
        total: totalOrders,
        ...counts,
      });
    } catch (error) {
      console.error("Error fetching order summary:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },
};
