import { customers } from "../store/customers.store.js";

export const getCustomers = (req, res) => {
    res.status(200).json({ "data": customers });
}
