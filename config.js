/* The only file that changes per customer app.
   To make the CFMoto or ArcBest app: copy this repo, change these values, add the customer's
   row (with its v3 config) in Supabase, and give it its own address. See README. */
window.APP_CONFIG = {
  customer: "NISSAN",                        // WMS sub-customer code (must exist in cust_app_customers)
  title: "Nissan Inventory",                 // header + browser tab
  shortTitle: "Nissan Inventory",            // home-screen icon label
  account: "ArcBest",                        // bill-to shown under the title
  fileBase: "Nissan",                        // Excel / PDF file names start with this
  api: "https://tjivcqxnkftujceumdtx.supabase.co/functions/v1/customer-app-v3",
  weather: { lat: 35.3859, lon: -94.3985, place: "Fort Smith" }   // header time, temperature and forecast
};
