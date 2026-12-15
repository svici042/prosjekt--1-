import {
    isValidCustomer,
    createCustomer
} from "../utils/customerUtilites.js";

export const addCustomer = (req, res) => {
    // Let validation handle requests without a body.
    const { name, email } = req.body ?? {};

    const newCustomer = { name, email };

    if (!isValidCustomer(newCustomer)) {
        return res.status(400).json({
            message: "Invalid customer data"
        });
    }

    const customer = createCustomer(name.trim(), email.trim());

    res.status(201).json({data: customer, message: "Created new user."})
}

