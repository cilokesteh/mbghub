# MBG Web Management System  
**Makan Bergizi Gratis (MBG)**

## 📌 Overview

The **MBG Web Management System** is a centralized platform designed to manage operations for the *Makan Bergizi Gratis* (Free Nutritious Meals) program.

This system supports foundations (*Yayasan*) with multiple operational branches (**SPPG**) that prepare and deliver nutritious meals to school children every morning. Each SPPG is capable of serving approximately **5,000 meals per day**.

The platform enables transparent coordination between:

- National Nutrition Agency (BGN)
- Foundations (Yayasan)
- SPPG branches
- Schools & teachers
- Government supervisors (sub-district heads, mayors, governors)

Its goal is to ensure accountability, food safety, financial transparency, and operational efficiency.

---

## 🏗 System Structure

### 1. BGN (Badan Gizi Nasional)
- Government-appointed institution.
- Provides funding of **IDR 15,000 per child (per pax)**.
- Transfers funds to the Foundation.

---

### 2. Foundation (Yayasan)

- Acts as **financial manager**.
- Receives funds from BGN.
- Distributes funds to SPPG branches every **2 weeks**.
- Earns profit from financial management.
- Oversees multiple SPPG branches.

---

### 3. SPPG (Food Production Branches)

- Responsible for:
  - Cooking meals
  - Packaging food
  - Delivering meals to schools every morning
- Each SPPG serves ~5,000 meals/day.
- Receives operational funds from the Foundation.
- Earns profit from food production and delivery.

---

### 4. Schools & Teachers

- Receive daily meals.
- Teachers validate:
  - Food is not poisonous
  - Food is not stale
  - Portions are correct
- Ensure no child misses out.

---

### 5. Government Supervisors

Includes:

- Sub-district heads
- Mayors
- Governors

They monitor:

- Distribution
- Food quality
- Program compliance

---

## ⚙ Core Features

### 🏢 Foundation Management
- Multi-SPPG management
- Financial distribution tracking
- Profit reporting

### 🍱 SPPG Operations
- Daily cooking schedules
- Delivery tracking
- Production capacity monitoring
- Profit calculation

### 🏫 School Validation
- Meal receipt confirmation
- Food quality assessment
- Portion verification

### 💰 Financial Flow
- BGN → Foundation funding
- Foundation → SPPG biweekly disbursement
- Per-pax calculation (15,000 IDR)
- Transparent accounting

### 🛂 Government Oversight
- Monitoring dashboards
- Compliance reporting
- Distribution verification

---

## 📊 High-Level Workflow

```text
BGN
 ↓
Foundation (Yayasan)
 ↓ (every 2 weeks)
SPPG
 ↓ (daily)
Schools
 ↓
Teacher Validation

## Versions

### Version 1.0.0

- Initial release

### Version 1.0.1

- The side menu is more dynamic according to the role of the logged in user.
- The dashboard is also dynamic, the content changes according to the role of the logged in user.
- Expanding the user role from the previous foundation and SPPG to: BGN, regional head, foundation, SPPG, supplier, school and Agrojabar.
- Applying the selection of provinces, cities/districts, sub-districts and villages across all MBG entities such as foundations, SPPGs, suppliers and schools.
- Add a settings submenu to make changes to the user profile.
- Added password change facility in settings menu.

### Version 1.0.2

- Fix mbghub logo.
- Fix favicon website.
- Update landing page with background image slider and new design.
- Fix sidebar menu for mobile view.
- Optimize new branches page faster loading.

### Version 1.0.3

- Optimize organizations page faster loading.
- Optimize products page faster loading.
- Optimize schools page faster loading.
- Optimize suppliers page faster loading.
- Optimize settings page faster loading.
- Optimize users page faster loading.
- Optimize purchase request page faster loading.
- Update ui and logic purchase request authorization only admin and branch.
- Add new feature cancel on purchase request.
- Change list of purchase request from "Request ID" to "Request Number".
- Update command ui of list of purchase more simplified.

### Version 1.0.4

- Fix schools table status value.
- Remove unused table branch products.
- Update purchase request status check.
- Update database interface.
- Fix ui back button on new and detail page when openned by owner user, include user role: branches, organizations, suppliers and schools.


