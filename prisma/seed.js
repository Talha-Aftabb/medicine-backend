const { Role } = require("@prisma/client");
const db = require("../db");
const { hashingPassword } = require("../services/auth/auth.services");

const createFirstAdmin = async () => {
  const email =
    process.env.NEXT_PUBLIC_ADMIN_EMAIL || "info@apotheekcentraal.com";
  const password = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "Admin@123";

  if (
    await db.user.findFirst({
      where: {
        email,
        deleted: false,
      },
    })
  ) {
    return console.log("Admin Already Exists!");
  }
  const hashedPassword = await hashingPassword({ password });

  const ipAddress = (
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress ||
    ""
  )
    .split(",")[0]
    .trim();

  const admin = await db.user.create({
    data: {
      email,
      password: hashedPassword,
      name: "apotheekcentraal",
      role: Role.ADMIN,
      lastSignInIp: ipAddress,
    },
  });
  return admin;
};

async function main() {
  await createFirstAdmin();
  console.log("seed!");
}

async () => {
  try {
    await createFirstAdmin();
  } catch (e) {
    console.error(e);
  } finally {
    await db.$disconnect();
  }
};

main();
