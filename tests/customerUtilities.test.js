import { beforeEach, describe, test, expect, vi } from "vitest";
import { isValidCustomer } from "../src/utils/customerUtilites.js";

describe("isValidCustomer", () => {
    test("accepts a valid customer", () => {
        const customer = {
            name: "Per Hansen",
            email: "per@example.com"
        };

        expect(isValidCustomer(customer)).toBe(true);
    });

    // Change one field at a time to isolate each validation rule.
    test.each([
        ["missing name", { email: "per@example.com" }],
        ["empty name", { name: "", email: "per@example.com" }],
        ["whitespace-only name", { name: "   ", email: "per@example.com" }],
        ["missing email", { name: "Per Hansen" }],
        ["email without @", { name: "Per Hansen", email: "perexample.com" }]
    ])("rejects invalid data (%s)", (_, customer) => {
        expect(isValidCustomer(customer)).toBe(false);
    });
});

describe("createCustomer", () => {
    let customers;
    let createCustomer;

    beforeEach(async () => {
        // Reload both modules so each test gets a fresh array and ID counter.
        vi.resetModules();
        ({ customers } = await import("../src/store/customers.store.js"));
        ({ createCustomer } = await import("../src/utils/customerUtilites.js"));

        expect(customers).toHaveLength(2);
    });

    test("returns the supplied name and email", () => {
        const customer = createCustomer("Per Hansen", "per@example.com");

        expect(customer.name).toBe("Per Hansen");
        expect(customer.email).toBe("per@example.com");
    });

    test("assigns a numeric id", () => {
        const customer = createCustomer("Per Hansen", "per@example.com");

        expect(customer.id).toBeTypeOf("number");
    });

    test("appends the customer without changing the original two", () => {
        const originals = structuredClone(customers);
        const customer = createCustomer("Per Hansen", "per@example.com");

        expect(customers).toEqual([...originals, customer]);
    });

    test("assigns unique IDs across all customers", () => {
        createCustomer("Per Hansen", "per@example.com");
        createCustomer("Liv Berg", "liv@example.com");

        const ids = customers.map(customer => customer.id);
        expect(new Set(ids).size).toBe(4);
    });

    test("assigns sequential IDs starting at 3", () => {
        const first = createCustomer("Per Hansen", "per@example.com");
        const second = createCustomer("Liv Berg", "liv@example.com");
        const third = createCustomer("Jan Dahl", "jan@example.com");

        expect([first.id, second.id, third.id]).toEqual([3, 4, 5]);
    });
});

describe("getCustomerByID", () => {
    let createCustomer;
    let getCustomerByID;

    beforeEach(async () => {
        // Reload the store and counter together, even for read-only lookups.
        vi.resetModules();
        const { customers } = await import("../src/store/customers.store.js");
        ({ createCustomer, getCustomerByID } = await import("../src/utils/customerUtilites.js"));
        expect(customers).toHaveLength(2);
    });

    test.each([
        { id: 1, name: "Ola Nordmann", email: "ola@example.com" },
        { id: 2, name: "Kari Nordmann", email: "kari@example.com" }
    ])("finds the original customer with ID $id", customer => {
        expect(getCustomerByID(customer.id)).toStrictEqual(customer);
    });

    test("returns undefined for an unknown ID", () => {
        expect(getCustomerByID(999)).toBeUndefined();
    });

    test("finds a newly created customer", () => {
        createCustomer("Per Hansen", "per@example.com");

        expect(getCustomerByID(3)).toStrictEqual({
            id: 3,
            name: "Per Hansen",
            email: "per@example.com"
        });
    });

    test("finds the middle customer among three new customers", () => {
        createCustomer("Per Hansen", "per@example.com");
        createCustomer("Liv Berg", "liv@example.com");
        createCustomer("Jan Dahl", "jan@example.com");

        expect(getCustomerByID(4)).toStrictEqual({
            id: 4,
            name: "Liv Berg",
            email: "liv@example.com"
        });
    });
});
