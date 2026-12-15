import { getCustomerByID } from "../utils/customerUtilites.js";

export const getCustomerById = (req, res) => {
    const { customerId } = req.params;

    // Only convert decimal digits so values like "1e2" cannot become valid IDs.
    const id = /^\d+$/.test(customerId) ? Number(customerId) : NaN;
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Invalid customer ID." });
    }

    const customer = getCustomerByID(id);
    if (!customer) {
        return res.status(404).json({
            error: "Customer not found."
        });
    }

    res.status(200).json({ data: customer });
}
