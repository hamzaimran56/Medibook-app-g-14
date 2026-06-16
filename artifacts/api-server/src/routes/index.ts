import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth.js";
import departmentsRouter from "./departments.js";
import doctorsRouter from "./doctors.js";
import schedulesRouter from "./schedules.js";
import appointmentsRouter from "./appointments.js";
import usersRouter from "./users.js";
import notificationsRouter from "./notifications.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/departments", departmentsRouter);
router.use("/doctors", doctorsRouter);
router.use("/schedules", schedulesRouter);
router.use("/appointments", appointmentsRouter);
router.use("/users", usersRouter);
router.use("/notifications", notificationsRouter);

export default router;
