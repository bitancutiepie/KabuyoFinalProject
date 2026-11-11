# **Project Details / PRD** 

## **1\. Project Overview**

**Title: Kabuyo**

**Track:** Business Analytics (BA), with System Management elements (inventory and reservations)

**Purpose:** A web platform where buyers can browse, compare, inquire about, and reserve cars online, and where admins manage inventory, customer requests, and sales, with dashboards that support business decisions.

**Target users:**

* **Buyers/visitors:** people looking for a car within a budget  
* **Sellers:** people who want to consign a car  
* **Admin/dealership staff:** manage cars, inquiries, reservations, and reports

## **2\. Objectives**

1. Make car browsing and comparison easy on any device.  
2. Digitize inquiries, reservations, and test-drive bookings.  
3. Give admins inventory control and sales analytics.  
4. Demonstrate a full-stack system (HTML/CSS/JS \+ Node.js/Express \+ database).

## **3\. User Roles**

| Role | Access |
| ----- | ----- |
| Guest | Browse, search, view details, compare, use loan calculator |
| Buyer | Everything above, plus inquiries, reservations, test drives, reviews, receipts |
| Seller (buyer account) | Submit a car for consignment |
| Admin | Dashboard, inventory, inquiries, reservations, analytics |

## 

## **4\. Features by Module (MVP)**

**A. Public Browsing**

* Car listing, search, and filters (brand, type, price, year)  
* Budget filter  
* Car details page with photo gallery, specs, and related cars  
* Specs comparison (2–3 cars)  
* Simplified virtual showroom (image-based 360°/slider viewer)  
* Loan calculator

**B. Accounts**

* Register, login, logout  
* Buyer and admin accounts with role-based access

**C. Buyer Transactions**

* Reservation with an expiration timer (e.g., 48 hours, auto-expires)  
* Test-drive booking  
* Product inquiry tickets and price negotiation inquiry  
* Reviews/testimonials  
* Digital receipt (**simulated**)  
* Simulated reservation and down payment (no real money)

**D. Seller Submission (simplified)**

* Form for car details, photos, and upload of OR/CR as a file (admin marks it "verified" manually)  
* Commission shown as a calculation only (e.g., X% of the price)  
* Terms and agreement as a checkbox saved to the record

**E. Admin Panel**

* Dashboard summary (cars, reservations, inquiries, sales)  
* Inventory CRUD and an availability toggle  
* Inquiry and reservation management (approve, reject, reply, status update)  
* Test-drive schedule management

**F. Analytics (key for BA)**

* Sales over time  
* Top brands/models  
* Inquiries vs. reservations vs. sales (conversion funnel)  
* Inventory status and price-range distribution  
* Charts built with Chart.js (or similar)

## **5\. Out of Scope**

* **Removed:** Facebook/Instagram sync, real payment gateway, real loan processing, legal/vehicle registration verification, automatic expert verification, external dealership integrations  
* **Optional stretch (only if time allows):** customer bidding

## **6\. Tech Stack**

| Layer | Tools |
| ----- | ----- |
| Front-end | HTML, CSS (Bootstrap or Tailwind), JavaScript |
| Back-end | Node.js \+ Express.js (REST API) |
| Database | MySQL 8 — hosted MySQL-compatible service (TiDB Cloud), with local MySQL 8 as the offline fallback |
| Auth | JWT or sessions, bcrypt for passwords |
| Charts | Chart.js |
| Tools | Git/GitHub, Figma, Postman, VS Code |

> **Note on what is being graded.** The database engine is an implementation
> detail and may change without affecting the deliverable. What this project is
> assessed on is the **back end: a Node.js + Express.js REST API** that owns the
> system's data, business rules, authorization and analytics endpoints. The API
> is the system of record — every page is a client of it, and no page holds
> business state of its own.

## **7\. Main Data Entities**

Users, Cars, CarImages, Inquiries, Reservations, TestDrives, Reviews, Transactions (simulated receipts), SellerSubmissions

## **8\. Non-Functional Requirements**

* Responsive on mobile, tablet, and desktop  
* Passwords hashed and routes protected by role  
* Page loads in under 3 seconds on normal connections  
* Clean, consistent UI

