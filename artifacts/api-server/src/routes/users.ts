import { Router } from "express";
import type { Response } from "express";
import { Appointment } from "../models/Appointment.js";
import { User } from "../models/User.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

router.get("/me", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findOne({ _id: req.user!.userId, deletedAt: null }).select("-password -refreshToken");
  if (!user) { res.status(404).json({ message: "User not found" }); return; }
  res.json(user);
});

router.put("/me", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, phone, profileImage } = req.body;
  const user = await User.findOneAndUpdate(
    { _id: req.user!.userId, deletedAt: null },
    { $set: { name, phone, profileImage } },
    { returnDocument: "after" },
  ).select("-password -refreshToken");
  if (!user) { res.status(404).json({ message: "User not found" }); return; }
  res.json(user);
});

router.get("/", authenticate, requireRole("ADMIN"), async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await User.find({ role: "PATIENT", deletedAt: null })
    .select("-password -refreshToken")
    .sort({ createdAt: -1 });

  const usersWithStats = await Promise.all(
    users.map(async (u) => {
      const totalAppointments = await Appointment.countDocuments({ patientId: u._id, deletedAt: null });
      return { ...u.toObject(), totalAppointments };
    }),
  );

  res.json(usersWithStats);
});

router.get("/admin-stats", authenticate, requireRole("ADMIN"), async (_req: AuthRequest, res: Response): Promise<void> => {
  const [totalPatients] = await Promise.all([
    User.countDocuments({ role: "PATIENT", deletedAt: null, isActive: true }),
  ]);
  res.json({ totalPatients });
});

router.patch("/:id/status", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { isActive } = req.body;
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "PATIENT", deletedAt: null },
    { $set: { isActive } },
    { returnDocument: "after" },
  ).select("-password -refreshToken");
  if (!user) { res.status(404).json({ message: "User not found" }); return; }
  res.json(user);
});

export default router;
