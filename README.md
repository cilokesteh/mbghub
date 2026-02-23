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

### Version 1.0.5

- Optimize signup page faster loading.
- Optimize login page faster loading.
- Optimize orders page faster loading.
- Optimize notifications page faster loading.
- Optimize analytics page faster loading.
- Add new feature forgot password.
- Optimize sidebar menu faster loading.
- Change purchase request details content language to Indonesian.
- Fix purchase request status, removing delivered and received status.
- Update cancel button on new request to optionaly save to draft request.
- Fix role on draft requests only owner branch has access to edit.
- Fix organization role only see open purchase requests not draft.
- Add feature edit purchase request.
- Add feature automatically update purchase request status to "expired" for expired purchase by system.
- Add feature reject purchase request by organization.
- Fix supplier role can see his own product details.
- Update purchase request item table render from side into below table for larger screen.
- Add feature organization role can choose supplier for each purchase request item.

### Version 1.0.6

- Fix only show branch name on list of request only when open by yayasan/organization not by sppg/branch.
- Fix purchase items table change preferred_supplier_id to supplier_product_id.
- Add feature yayasan/organization can reject purchase request from sppg/branch.
- Add feature yayasan/organization can sumbit order from purchase request whether partially or fully.
- Fix bug back button on some of page.
- Fix buf useRouter when openning page from different state.
- Remove duplicate ui element "Ketahanan" on product details.

### Version 1.0.7

- Fix bug product items not showing when organization/yayasan already choose supplier.
- Add feature tp show choosen supplier product on purchase request details when opened by organization/yayasan.
- Add feature to clear choosen supplier product on purchase request details when opened by organization/yayasan.
- Fix to add confirmation dialog when to clear choosen supplier product.
- Fix UI bug still shown action button on list of requests when not open by organization/yayasan.
- Update UI clear choosen supplier alert dialog.
- Update UI purchase request action button
- Update clear choosen supplier button to automatically refresh purchase request item after succeeded.
- Update choose supplier button to automatically refresh purchase request item after succeeded.

### Version 1.0.8

- Upddate UI landing page, remove all sign-up button and change to login.
- Fix bug submit order failed to order when open by organization/yayasan.

## Version 1.1.0
- Add feature purchase requests total estimated amount each time assign new supplier or remove existing supplier.
- Update longitude and attitude input field into map picker.
- Fix all permission page more details.
- Add feature to link and unlink subordinate from dashboard.
- Add summary to all main page.

