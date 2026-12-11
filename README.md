# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.




# Stockroom

**A digital stockroom and kitchen operations management system.**

Stockroom is a web application designed to help a team manage
purchasing, deliveries, stockroom activities and kitchen operations in
one place. It brings the people involved in the process into a shared
workspace, with information stored in Firebase.

🔗 **Live application:** <https://noahmuthama.github.io/stockroom/>



## What Stockroom is for

Keeping track of supplies is more than recording what is in a store. A
team also needs to know what has been ordered, what suppliers have
delivered, whether the delivered goods are in good condition, and what
information should be passed to the kitchen.

Stockroom is being developed to make those activities easier to follow
and manage. Its aim is to give each team member the tools and
information relevant to their responsibilities.

## Main work areas

The application is organised around different responsibilities:

-   **Manager** -- oversees purchasing and the wider operation.
-   **Storekeeper** -- follows assigned purchase orders, checks incoming
    deliveries, records accepted and rejected quantities, notes
    shortages or quality issues, and submits delivery receipts.
-   **Supplier** -- participates in the supply process through the
    supplier-facing workflow.
-   **Cook** -- works with kitchen and recipe-related information.
-   **Chief Cook** -- supports recipe and kitchen coordination.

The exact actions available to each role depend on the current
application build and the permissions configured for that account.

## Storekeeper workflow

The storekeeper area currently includes a delivery-checking workflow:

1.  View purchase orders assigned to the signed-in storekeeper.
2.  Review the supplier, expected delivery date, ordered products,
    quantities and agreed prices.
3.  Record the quantity physically delivered for each product.
4.  Record the quantity accepted in good condition.
5.  Add notes about damaged, spoiled or otherwise problematic goods.
6.  Review calculated shortages, rejected quantities and the amount
    payable for accepted goods.
7.  Submit a delivery receipt.

A submitted receipt is saved in Firestore and linked to its purchase
order. The workflow checks that the order is still assigned to the
storekeeper, is accepted, and does not already have a submitted receipt.

The storekeeper dashboard also displays supplier information and
previously submitted delivery receipts.

## Technology

Stockroom is built with:

-   **React** -- application interface and reusable components.
-   **Tailwind CSS** -- responsive styling and light/dark theme classes.
-   **Firebase Authentication** -- user sign-in and identity.
-   **Cloud Firestore** -- application records and live data updates.
-   **GitHub Pages** -- published web application.

The Storekeeper dashboard uses Firestore real-time listeners to keep
assigned purchase orders, delivery receipts and supplier information
updated.

## Open the application

Visit the live application:

**[Open Stockroom](https://noahmuthama.github.io/stockroom/)**

Sign in using an account configured for the application. Access to
dashboards and records is controlled by the application's authentication
and Firestore security rules.

## Development setup

The project is a React application. To work on the source locally:

1.  Clone or download the project repository.
2.  Open the project folder in a terminal.
3.  Install the dependencies using the package manager and lockfile
    provided by the project.
4.  Configure the Firebase project settings required by the application.
5.  Start the local development server using the script defined in
    `package.json`.

For example, in a project configured with npm:

``` bash
npm install
npm run dev
```

Build the production version using the build script defined in
`package.json` (commonly `npm run build`).

> The exact scripts, Firebase configuration method and deployment
> command should be confirmed against the current repository files
> before changing or deploying the project.

## Data and access

Stockroom uses Firebase services, so the application depends on the
Firebase project configuration and Firestore security rules.

-   Users should sign in with their own authorised accounts.
-   Role permissions should be enforced by Firestore rules as well as by
    the interface.
-   Do not place private API keys, service-account credentials or other
    secrets in frontend source files.
-   Do not commit `.env` files containing private credentials.
-   Test security-rule changes with the intended user roles before
    deploying them.

## Current development direction

Stockroom is an evolving project. The goal is to make stock and kitchen
operations easier to coordinate while keeping each role's workflow
clear.

Possible future improvements include:

-   Better stock-level and stock-movement tracking.
-   Usage history and material-consumption records.
-   Low-stock warnings and reorder planning.
-   Delivery and purchasing reports.
-   AI-assisted analysis of stock trends and delivery discrepancies.

These are development directions, not a promise that every feature is
already available in the live application.

## Project status

The live application is available at the link above. Features and
workflows may continue to change as development progresses.


**Stockroom**\
*Clearer records. Better coordination. More informed stock management.*
