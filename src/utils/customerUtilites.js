import { customers } from "../store/customers.store.js";

export const isValidCustomer = (customer) => {
    return (
        customer &&
        typeof customer.name === "string" &&
        customer.name.trim() !== "" &&
        typeof customer.email === "string" &&
        customer.email.includes("@")
    );
}


// The two initial customers already use IDs 1 and 2.
let nextId = 3;
export const createCustomer = (name, email) => {
    let customer = {
        id: nextId++,
        name,
        email
    }

    customers.push(customer);
    return customer;
}

export const getCustomerByID = (id) => {
    return customers.find(customer => customer.id === id);
}

