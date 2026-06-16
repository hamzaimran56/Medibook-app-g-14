import { logger } from "../lib/logger.js";
import { Appointment } from "../models/Appointment.js";
import { Department } from "../models/Department.js";
import { Doctor } from "../models/Doctor.js";
import { DoctorSchedule } from "../models/DoctorSchedule.js";
import { User } from "../models/User.js";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"] as const;

const DEPT_LIST = [
  { name: "Cardiology", description: "Heart and cardiovascular diseases", status: "ACTIVE" },
  { name: "Neurology", description: "Brain and nervous system disorders", status: "ACTIVE" },
  { name: "Orthopedics", description: "Bones, muscles, and joints", status: "ACTIVE" },
  { name: "Pediatrics", description: "Medical care for infants, children, and adolescents", status: "ACTIVE" },
  { name: "Dermatology", description: "Skin, hair, and nail conditions", status: "ACTIVE" },
  { name: "General Medicine", description: "General health consultations and diagnostics", status: "ACTIVE" },
];

export async function seedDatabase(): Promise<void> {
  try {
    // --- Departments ---
    const deptCount = await Department.countDocuments({ deletedAt: null });
    let departments = await Department.find({ deletedAt: null }).sort({ name: 1 });
    if (deptCount < DEPT_LIST.length) {
      for (const d of DEPT_LIST) {
        const exists = await Department.findOne({ name: d.name, deletedAt: null });
        if (!exists) {
          await Department.create(d);
        }
      }
      departments = await Department.find({ deletedAt: null }).sort({ name: 1 });
      logger.info(`Seeded ${departments.length} departments`);
    }

    // --- Admin user ---
    let adminUser = await User.findOne({ $or: [{ email: "admin@medibook.com" }, { phone: "+10000000000" }] });
    if (!adminUser) {
      try {
        adminUser = new User({
          name: "Admin User",
          email: "admin@medibook.com",
          phone: "+10000000000",
          password: "Admin@123",
          role: "ADMIN",
          isActive: true,
        });
        await adminUser.save();
        logger.info("Admin user seeded: admin@medibook.com / Admin@123");
      } catch (e: unknown) {
        if ((e as { code?: number }).code !== 11000) throw e;
        adminUser = await User.findOne({ $or: [{ email: "admin@medibook.com" }, { phone: "+10000000000" }] }) as InstanceType<typeof User>;
        logger.info("Admin user already exists");
      }
    }

    // --- Patient user ---
    let patientUser = await User.findOne({ $or: [{ email: "patient@medibook.com" }, { phone: "+10000000001" }] });
    if (!patientUser) {
      try {
        patientUser = new User({
          name: "John Patient",
          email: "patient@medibook.com",
          phone: "+10000000001",
          password: "Patient@123",
          role: "PATIENT",
          isActive: true,
        });
        await patientUser.save();
        logger.info("Patient user seeded: patient@medibook.com / Patient@123");
      } catch (e: unknown) {
        if ((e as { code?: number }).code !== 11000) throw e;
        patientUser = await User.findOne({ $or: [{ email: "patient@medibook.com" }, { phone: "+10000000001" }] }) as InstanceType<typeof User>;
        logger.info("Patient user already exists");
      }
    }
    // Ensure patient credentials are always correct (idempotent fix)
    if (patientUser) {
      let dirty = false;
      if (patientUser.email !== "patient@medibook.com") { patientUser.email = "patient@medibook.com"; dirty = true; }
      if (patientUser.name !== "John Patient") { patientUser.name = "John Patient"; dirty = true; }
      if (patientUser.role !== "PATIENT") { patientUser.role = "PATIENT"; dirty = true; }
      // Always reset password so it is hashed correctly
      patientUser.password = "Patient@123";
      await patientUser.save();
      if (dirty) logger.info("Patient user credentials updated");
    }

    // --- Doctors ---
    const doctorCount = await Doctor.countDocuments({ deletedAt: null });
    if (doctorCount < 6 && departments.length >= 6) {
      const doctorData = [
        { name: "Dr. Sarah Johnson", qualification: "MD, FACC", experience: 12, fee: 150, bio: "Experienced cardiologist specializing in preventive cardiology and heart failure management.", departmentId: departments[0]._id, rating: 4.8 },
        { name: "Dr. Michael Chen", qualification: "MD, PhD, FAAN", experience: 15, fee: 175, bio: "Neurologist with expertise in stroke, epilepsy, and movement disorders.", departmentId: departments[1]._id, rating: 4.9 },
        { name: "Dr. Emily Williams", qualification: "MD, MS, FAAOS", experience: 10, fee: 140, bio: "Orthopedic surgeon specializing in sports injuries and joint replacement.", departmentId: departments[2]._id, rating: 4.7 },
        { name: "Dr. James Brown", qualification: "MD, FAAP", experience: 8, fee: 120, bio: "Pediatrician dedicated to comprehensive care for children from birth through adolescence.", departmentId: departments[3]._id, rating: 4.6 },
        { name: "Dr. Lisa Anderson", qualification: "MD, FAAD", experience: 9, fee: 130, bio: "Dermatologist experienced in medical, surgical, and cosmetic dermatology.", departmentId: departments[4]._id, rating: 4.5 },
        { name: "Dr. Robert Martinez", qualification: "MD, MRCP", experience: 11, fee: 100, bio: "General practitioner providing comprehensive primary care and health screenings.", departmentId: departments[5]._id, rating: 4.7 },
      ];

      for (const d of doctorData) {
        const exists = await Doctor.findOne({ name: d.name, deletedAt: null });
        if (!exists) {
          const doctor = await Doctor.create(d);

          // Create schedules for this doctor
          const schedules = DAYS.map((day) => ({
            doctorId: doctor._id,
            day,
            startTime: "09:00",
            endTime: "17:00",
            slotDuration: 30,
          }));
          await DoctorSchedule.insertMany(schedules);
        }
      }
      logger.info("Doctors and schedules seeded");
    }

    // --- Sample appointments ---
    const apptCount = await Appointment.countDocuments({ patientId: patientUser._id });
    if (apptCount === 0) {
      const doctors = await Doctor.find({ deletedAt: null }).limit(2);
      if (doctors.length >= 2) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const fmt = (d: Date) =>
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

        await Appointment.insertMany([
          {
            patientId: patientUser._id,
            doctorId: doctors[0]._id,
            departmentId: doctors[0].departmentId,
            appointmentDate: fmt(tomorrow),
            appointmentTime: "09:00",
            status: "CONFIRMED",
          },
          {
            patientId: patientUser._id,
            doctorId: doctors[1]._id,
            departmentId: doctors[1].departmentId,
            appointmentDate: fmt(today),
            appointmentTime: "10:30",
            status: "COMPLETED",
          },
        ]);
        logger.info("Sample appointments seeded");
      }
    }

    logger.info("Seed complete. Admin: admin@medibook.com / Admin@123 | Patient: patient@medibook.com / Patient@123");
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}
