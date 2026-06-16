import { Router } from "express";
import type { Response } from "express";
import { Notification } from "../models/Notification.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const filter: Record<string, unknown> = {
    $or: [{ recipientType: "ALL" }, { recipientType: user.role }, { recipientId: user.userId }],
  };
  const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json(notifications);
});

router.post("/", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, message, recipientType, recipientId } = req.body;
  if (!title || !message) {
    res.status(400).json({ message: "Title and message are required" });
    return;
  }
  const notification = new Notification({ title, message, recipientType: recipientType ?? "ALL", recipientId });
  await notification.save();
  res.status(201).json(notification);
});

export default router;
