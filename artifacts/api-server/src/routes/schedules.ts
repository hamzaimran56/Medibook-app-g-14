import { Router } from "express";
import type { Request, Response } from "express";
import { DoctorSchedule } from "../models/DoctorSchedule.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

router.get("/:doctorId", async (req: Request, res: Response): Promise<void> => {
  const schedules = await DoctorSchedule.find({ doctorId: req.params.doctorId, deletedAt: null });
  res.json(schedules);
});

router.post("/", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { doctorId, day, startTime, endTime, slotDuration } = req.body;
  if (!doctorId || !day || !startTime || !endTime) {
    res.status(400).json({ message: "Required fields missing" });
    return;
  }
  const schedule = new DoctorSchedule({ doctorId, day, startTime, endTime, slotDuration: slotDuration ?? 30 });
  await schedule.save();
  res.status(201).json(schedule);
});

router.put("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const schedule = await DoctorSchedule.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: req.body },
    { returnDocument: "after" },
  );
  if (!schedule) { res.status(404).json({ message: "Schedule not found" }); return; }
  res.json(schedule);
});

router.delete("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const schedule = await DoctorSchedule.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!schedule) { res.status(404).json({ message: "Schedule not found" }); return; }
  res.json({ message: "Schedule deleted" });
});

export default router;
