import express from "express";

import { getCustomers } from "../controllers/getCustomers.js";
import { getCustomerById } from "../controllers/getCustomerById.js";
import { addCustomer } from "../controllers/addCustomer.js";


const router = express.Router();

router.get("/", getCustomers);
router.get("/:customerId", getCustomerById);
router.post("/", addCustomer);

export default router;
