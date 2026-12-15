import express from "express";

import customerRoutes from "./routes/customerRoutes.js";


const app = express();

/* Middleware to parse incoming JSON requests */
app.use(express.json());

/* Routes */
app.use("/api/customers", customerRoutes);

export default app;
