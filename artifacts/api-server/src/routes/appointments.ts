import { Router } from "express";
import type { Response } from "express";
import { Appointment } from "../models/Appointment.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { status, doctorId, departmentId, date, page = "1", limit = "20" } = req.query;
  const filter: Record<string, unknown> = { deletedAt: null };

  if (user.role === "PATIENT") {
    filter.patientId = user.userId;
  } else {
    if (doctorId) filter.doctorId = doctorId;
    if (departmentId) filter.departmentId = departmentId;
    if (date) filter.appointmentDate = date;
  }
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Appointment.countDocuments(filter);
  const appointments = await Appointment.find(filter)
    .populate("patientId", "name email phone profileImage")
    .populate({ path: "doctorId", populate: { path: "departmentId", select: "name" } })
    .populate("departmentId", "name")
    .sort({ appointmentDate: -1, appointmentTime: -1 })
    .skip(skip)
    .limit(Number(limit));

  res.json({ appointments, total, page: Number(page), limit: Number(limit) });
});

router.get("/stats", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const filter: Record<string, unknown> = { deletedAt: null };
  if (user.role === "PATIENT") filter.patientId = user.userId;

  const today = new Date().toISOString().split("T")[0];

  const [total, upcoming, completed, cancelled, today_count] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.countDocuments({ ...filter, status: { $in: ["PENDING", "CONFIRMED"] }, appointmentDate: { $gte: today } }),
    Appointment.countDocuments({ ...filter, status: "COMPLETED" }),
    Appointment.countDocuments({ ...filter, status: "CANCELLED" }),
    Appointment.countDocuments({ ...filter, appointmentDate: today }),
  ]);

  res.json({ total, upcoming, completed, cancelled, today: today_count });
});

router.post("/", authenticate, requireRole("PATIENT"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { doctorId, departmentId, appointmentDate, appointmentTime, notes } = req.body;
  if (!doctorId || !departmentId || !appointmentDate || !appointmentTime) {
    res.status(400).json({ message: "Required fields missing" });
    return;
  }

  const existing = await Appointment.findOne({
    doctorId,
    appointmentDate,
    appointmentTime,
    status: { $nin: ["CANCELLED"] },
    deletedAt: null,
  });
  if (existing) {
    res.status(409).json({ message: "This slot is already booked. Please choose another time." });
    return;
  }

  const appointment = new Appointment({
    patientId: req.user!.userId,
    doctorId,
    departmentId,
    appointmentDate,
    appointmentTime,
    status: "PENDING",
    notes,
  });
  await appointment.save();

  const populated = await appointment.populate([
    { path: "patientId", select: "name email phone" },
    { path: "doctorId", populate: { path: "departmentId", select: "name" } },
    { path: "departmentId", select: "name" },
  ]);

  res.status(201).json(populated);
});

router.patch("/:id/cancel", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const filter: Record<string, unknown> = { _id: req.params.id, deletedAt: null, status: { $in: ["PENDING", "CONFIRMED"] } };
  if (user.role === "PATIENT") filter.patientId = user.userId;

  const appointment = await Appointment.findOneAndUpdate(filter, { $set: { status: "CANCELLED" } }, { returnDocument: "after" });
  if (!appointment) {
    res.status(404).json({ message: "Appointment not found or cannot be cancelled" });
    return;
  }
  res.json(appointment);
});

router.patch("/:id/status", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body;
  const validStatuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ message: "Invalid status" });
    return;
  }
  const appointment = await Appointment.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { status } },
    { returnDocument: "after" },
  );
  if (!appointment) { res.status(404).json({ message: "Appointment not found" }); return; }
  res.json(appointment);
});

export default router;
