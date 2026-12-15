# Documentation
Document any implementations or changes made to the code, if applicable.
If you modify existing code, explain what was changed and why the modification was necessary.

For each test, describe:
- **What** is being tested.
- **Why** the test is necessary.
- **What** the expected outcome is.

# Implementation and Test Documentation:

## Your Answers

This is my Kodehode week 3 assignment. I used unit tests to check how the customer functions work and integration tests to check the Express API through HTTP.

### Getting started

You need Node.js and npm. I tested with Node.js 24.22.0 and npm 11.19.1. The project does not specify minimum versions in `package.json`.

Run these commands from the project folder.

| Command    |                      Purpose                                            |
| ---------  | ----------------------------------------------------------------------- |
| `npm ci`   | Install the dependencies from `package-lock.json`.                      |
| `npm start`| Start the API at http://localhost:3000.                                 |
| `npm test` | Run the full Vitest suite once. The server does not need to be running. |

### CI and security

GitHub Actions runs on pushes to `main`, pull requests targeting `main` and manual runs. It uses `npm ci` to install the exact versions in `package-lock.json`. Then `npm test` runs the Vitest unit tests and Supertest API tests. The dependency audit fails for moderate or higher vulnerabilities.

A separate job uses Gitleaks to scan project files and Git history. It redacts secret values and fails if it finds a leak.

To enable the local checks, install Gitleaks and run this command from the project folder.

```powershell
git config core.hooksPath .githooks
```

The pre-commit hook scans staged changes. The pre-push hook scans Git history. Both block the operation if Gitleaks is missing, the scan fails or a secret is found.

### Customer API

| Method |        Endpoint      |      Purpose        |             Success                     |
| ------ | -------------------- | ------------------- | --------------------------------------- |
| GET    | `/api/customers`     | List all customers  | 200 with an array in `data`             |
| GET    | `/api/customers/:id` | Find one customer   | 200 with one object in `data`           |
| POST   | `/api/customers`     | Register a customer | 201 with the new customer and a message |

An invalid ID returns 400 with `{"error":"Invalid customer ID."}`. A valid ID with no match returns 404 with `{"error":"Customer not found."}`. Failed registration validation returns 400 with `{"message":"Invalid customer data"}`.

Send this JSON body to `POST /api/customers` with `Content-Type: application/json`.

```json
{
    "name": "Per Hansen",
    "email": "per@example.com"
}
```

With only the two original customers, the first successful registration returns HTTP 201.

```json
{
    "data": {
        "id": 3,
        "name": "Per Hansen",
        "email": "per@example.com"
    },
    "message": "Created new user."
}
```

### Test results

| Category          | Tests  |
| ----------------- | ------ |
| Unit tests        | 16     |
| Integration tests | 28     |
| **Total**         | **44** |

All 44 tests passed in repeated runs during Stage 08, including five runs with shuffled file and test order. I did not measure coverage because no coverage provider was installed.

### Test setup and isolation

Vitest runs the tests. Supertest sends requests directly to the exported Express app without starting `server.js` or needing a fixed port. Both tools are development dependencies because the app runs without them.

Before each creation or lookup test, `vi.resetModules()` clears the module cache. Dynamic imports reload the store and utilities, restoring Ola and Kari and setting the next ID to 3. API tests reload the app and its dependencies the same way. Requests within one test share the app, so a GET after a POST checks what was actually saved.

### Test cases

#### `isValidCustomer()` (6 tests)

| What | Why | Expected outcome |
| ------------------------------- | ---------------------------------------------- | ------------- |
| Per Hansen with per@example.com | Accept a complete registration                 | true          |
| Missing name                    | Require a name                                 | false         |
| Empty name                      | Reject an empty string                         | false         |
| Spaces only in name             | Catch names that become empty after trimming   | false         |
| Missing email                   | Require an email address                       | false         |
| Email without @                 | Enforce the assignment's email rule            | false         |

#### `createCustomer()` (5 tests)

|      What              |           Why                      |                 Expected outcome                |
| ---------------------- | ---------------------------------- | ----------------------------------------------- |
| Register Per Hansen    | Keep the supplied details          | Per Hansen and per@example.com                  |
| Check the ID type      | Match the stored ID type           | A number                                        |
| Append one customer    | Protect existing records           | Both originals unchanged, then the new customer |
| Create two customers   | Avoid collisions with existing IDs | Four distinct IDs in the list                   |
| Create three customers | Catch skipped or repeated IDs      | 3, 4 and 5 in order                             |

#### `getCustomerByID()` (5 tests)

|               What             |          Why                  |       Expected outcome        |
| -----------------------------  | ----------------------------- | ----------------------------- |
| ID 1                           | Find the first record         | Complete Ola Nordmann object  |
| ID 2                           | Distinguish the second record | Complete Kari Nordmann object |
| ID 999                         | Handle an unknown ID          | `undefined`                   |
| ID 3 after one registration    | Find a newly added record     | Complete Per Hansen object    |
| ID 4 after three registrations | Select the middle record      | Complete Liv Berg object      |

#### `GET /api/customers` (5 tests)

|             What            |            Why                         |              Expected outcome                           |
| --------------------------- | -------------------------------------- | ------------------------------------------------------  |
| Request the list            | Check that the route is reachable      | HTTP 200                                                |
| Inspect the response format | Give clients a predictable field       | JSON with a data property                               |
| Check the data type         | Allow clients to iterate over the list | An array                                                |
| Count initial customers     | Catch missing or extra records         | Exactly two                                             |
| Compare both records        | Catch incorrect IDs, names or emails   | Full details for Ola Nordmann followed by Kari Nordmann |

#### `GET /api/customers/:id` (8 tests)

Each request checks the status and the full JSON body, including the `error` field for failed lookups.

|   What  |                   Why                           |      Expected outcome      |
| ------- | ----------------------------------------------- | -------------------------- |
| ID 1    | Return only the first customer                  | 200, Ola Nordmann in data  |
| ID 2    | Use the requested ID                            | 200, Kari Nordmann in data |
| ID 999  | Distinguish a missing record from invalid input | 404, Customer not found.   |
| ID abc  | Reject letters                                  | 400, Invalid customer ID.  |
| ID 1.5  | Reject fractions                                | 400, Invalid customer ID.  |
| ID 0    | Require a positive ID                           | 400, Invalid customer ID.  |
| ID -1   | Reject negative numbers                         | 400, Invalid customer ID.  |
| ID 1abc | Prevent partial parsing as 1                    | 400, Invalid customer ID.  |

#### `POST /api/customers` (15 tests)

Each rejected input below should return HTTP 400 with `{"message":"Invalid customer data"}`.

| What | Why | Expected outcome |
| --- | --- | --- |
| Register Per Hansen | Confirm the full creation response | 201, customer 3 and Created new user. |
| List customers after registration | Check that the new record was saved | 200, Ola, Kari and Per with all details |
| Fetch ID 3 after registration | Check that lookup sees the new record | 200, complete Per Hansen object |
| Register three people | Check ID allocation and list growth | Three 201 responses, unique numeric IDs 3, 4, 5 and five customers |
| Send spaces around both fields | Keep stored and returned values consistent | 201, trimmed name and email in both POST and GET |
| Missing name | Require a name | 400 |
| Empty name | Reject blank input | 400 |
| Whitespace-only name | Reject a name that trims to nothing | 400 |
| Missing email | Require contact details | 400 |
| Email without @ | Apply the email rule through the API | 400 |
| Numeric name | Require text before trimming | 400 |
| Numeric email | Reject non-string addresses | 400 |
| Empty object | Catch both missing fields | 400 |
| No request body | Prevent a server error before validation | 400 |
| Reject a request, list customers, then register Per | Protect the list and ID sequence | 400, then 200 with both originals unchanged, then 201 with ID 3 |

### Implementation changes

- The creation tests showed that new customers had a `nextId` field and skipped ID 3. I changed it to `id: nextId++` so the field matches the original records and the counter increases after assignment.
- I added `getCustomerByID()` so I could test lookups directly. The controller reuses it to keep the search in one place and returns only the requested customer instead of the full list.
- The list tests got 404 because the router used `/customers`. I changed the prefix to `/api/customers` to match the assignment and registered the missing `GET /:customerId` route for individual lookups.
- Express gives the controller a string, but stored IDs are numbers. The controller checks for decimal digits, converts the value to a number and requires a positive safe integer before searching.
- Only the missing-body POST test failed at first. Reading fields from `undefined` caused a TypeError and HTTP 500. Using `req.body ?? {}` lets normal validation reject the request before creating a customer or using an ID.

### Limitations

Customer data lives in memory and resets on restart. The assignment only checks that an email is a string containing `@`. Authentication and database storage are outside the assignment. Express handles malformed JSON with its default behavior.
