import { Router } from "express";
import type { Request, Response } from "express";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { DoctorSchedule } from "../models/DoctorSchedule.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

const DAY_NAMES = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

function generateSlots(startTime: string, endTime: string, slotDuration: number): string[] {
  const slots: string[] = [];
  const [startH, startM] = startTime.split(":").map(Number);
  const [endH, endM] = endTime.split(":").map(Number);
  let current = startH * 60 + startM;
  const end = endH * 60 + endM;
  while (current + slotDuration <= end) {
    const h = Math.floor(current / 60);
    const m = current % 60;
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    current += slotDuration;
  }
  return slots;
}

router.get("/", async (req: Request, res: Response): Promise<void> => {
  const { department, search, status } = req.query;
  const filter: Record<string, unknown> = { deletedAt: null, status: status ?? "ACTIVE" };
  if (department) filter.departmentId = department;
  if (search) filter.name = { $regex: search, $options: "i" };

  const doctors = await Doctor.find(filter)
    .populate("departmentId", "name")
    .sort({ name: 1 });
  res.json(doctors);
});

router.get("/:id", async (req: Request, res: Response): Promise<void> => {
  const doctor = await Doctor.findOne({ _id: req.params.id, deletedAt: null })
    .populate("departmentId", "name");
  if (!doctor) { res.status(404).json({ message: "Doctor not found" }); return; }
  res.json(doctor);
});

router.get("/:id/availability", async (req: Request, res: Response): Promise<void> => {
  const { date } = req.query;
  if (!date || typeof date !== "string") {
    res.status(400).json({ message: "date query param required (YYYY-MM-DD)" });
    return;
  }

  const dateObj = new Date(date);
  const dayName = DAY_NAMES[dateObj.getDay()];

  const schedule = await DoctorSchedule.findOne({
    doctorId: req.params.id,
    day: dayName,
    deletedAt: null,
  });

  if (!schedule) {
    res.json({ date, slots: [] });
    return;
  }

  const allSlots = generateSlots(schedule.startTime, schedule.endTime, schedule.slotDuration);

  const booked = await Appointment.find({
    doctorId: req.params.id,
    appointmentDate: date,
    status: { $nin: ["CANCELLED"] },
  }).select("appointmentTime");

  const bookedTimes = new Set(booked.map((a) => a.appointmentTime));
  const available = allSlots.filter((s) => !bookedTimes.has(s));

  res.json({ date, slots: available });
});

router.post("/", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { departmentId, name, qualification, experience, fee, bio, image, status } = req.body;
  if (!departmentId || !name || !qualification || !experience || !fee || !bio) {
    res.status(400).json({ message: "Required fields missing" });
    return;
  }
  const doctor = new Doctor({ departmentId, name, qualification, experience, fee, bio, image, status: status ?? "ACTIVE" });
  await doctor.save();
  res.status(201).json(await doctor.populate("departmentId", "name"));
});

router.put("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const doctor = await Doctor.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: req.body },
    { returnDocument: "after" },
  ).populate("departmentId", "name");
  if (!doctor) { res.status(404).json({ message: "Doctor not found" }); return; }
  res.json(doctor);
});

router.delete("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const doctor = await Doctor.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doctor) { res.status(404).json({ message: "Doctor not found" }); return; }
  res.json({ message: "Doctor deleted" });
});

export default router;
