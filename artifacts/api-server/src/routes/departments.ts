import { Router } from "express";
import type { Request, Response } from "express";
import { Department } from "../models/Department.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

router.get("/", async (_req: Request, res: Response): Promise<void> => {
  const departments = await Department.find({ deletedAt: null, status: "ACTIVE" }).sort({ name: 1 });
  res.json(departments);
});

router.get("/all", authenticate, requireRole("ADMIN"), async (_req: AuthRequest, res: Response): Promise<void> => {
  const departments = await Department.find({ deletedAt: null }).sort({ name: 1 });
  res.json(departments);
});

router.post("/", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, description, status } = req.body;
  if (!name || !description) {
    res.status(400).json({ message: "Name and description are required" });
    return;
  }
  const dept = new Department({ name, description, status: status ?? "ACTIVE" });
  await dept.save();
  res.status(201).json(dept);
});

router.put("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const dept = await Department.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: req.body },
    { returnDocument: "after" },
  );
  if (!dept) { res.status(404).json({ message: "Department not found" }); return; }
  res.json(dept);
});

router.delete("/:id", authenticate, requireRole("ADMIN"), async (req: AuthRequest, res: Response): Promise<void> => {
  const dept = await Department.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!dept) { res.status(404).json({ message: "Department not found" }); return; }
  res.json({ message: "Department deleted" });
});

export default router;
