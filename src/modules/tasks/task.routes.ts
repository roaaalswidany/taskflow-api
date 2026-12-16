
import { Router } from "express";
import { authenticate } from "../../auth/auth.middleware.js";
import * as taskController from "./task.controller.js";

const router = Router();

router.use(authenticate);

router.post("/", taskController.create);
router.get("/", taskController.getAll);
router.get("/:id", taskController.getOne);
router.patch("/:id", taskController.update);
router.delete("/:id", taskController.remove);

export default router;
