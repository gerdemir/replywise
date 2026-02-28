# 📖 Data Dictionary — Retail Sales & Return Analysis

This document describes all tables, columns, data types, constraints, and source mappings used in the `retail_sales_return_analyis` PostgreSQL database.

---

## 📥 Source Files

| File                | Format | Size (~) | Loads Into       | Description                         |
|---------------------|--------|----------|------------------|-------------------------------------|
| `Orders.csv`        | CSV    | 2.4 MB   | `raw_orders`     | Full order transaction history      |
| `Return.csv`        | CSV    | 6 KB     | `raw_returns`    | Orders flagged as returned          |
| `Shipping Cost.csv` | CSV    | 1 KB     | `raw_shipping`   | Shipping cost per unit by state     |

---

## 🗂️ Staging Tables (Raw / Landing Zone)

### `raw_orders`

Staging table used to land raw CSV order data before transformation into the star schema.

| Column             | Data Type        | Description                                    |
|--------------------|------------------|------------------------------------------------|
| `row_id`           | `INT`            | Row number in source file                      |
| `order_id`         | `VARCHAR(50)`    | Unique order identifier (business key)         |
| `order_date`       | `DATE`           | Date the order was placed                      |
| `ship_date`        | `DATE`           | Date the order was shipped                     |
| `delivery_duration`| `INT`            | Number of days between order and ship date     |
| `ship_mode`        | `VARCHAR(50)`    | Shipping mode (Standard Class, First Class, etc.) |
| `customer_id`      | `VARCHAR(15)`    | Customer identifier                            |
| `customer_name`    | `VARCHAR(100)`   | Full name of the customer                      |
| `segment`          | `VARCHAR(50)`    | Customer segment (Consumer, Corporate, Home Office) |
| `country`          | `VARCHAR(50)`    | Destination country                            |
| `city`             | `VARCHAR(50)`    | Destination city                               |
| `state`            | `VARCHAR(50)`    | Destination state                              |
| `postal_code`      | `VARCHAR(20)`    | Destination postal/ZIP code                    |
| `region`           | `VARCHAR(50)`    | Sales region (West, East, Central, South)      |
| `product_id`       | `VARCHAR(20)`    | Product identifier                             |
| `category`         | `VARCHAR(50)`    | Product category (Furniture, Technology, Office Supplies) |
| `sub_category`     | `VARCHAR(50)`    | Product sub-category (e.g., Chairs, Phones)    |
| `product_name`     | `VARCHAR(150)`   | Full product description                       |
| `sales`            | `NUMERIC(10,2)`  | Gross revenue for the line item                |
| `quantity`         | `INT`            | Number of units ordered                        |
| `discount`         | `NUMERIC(5,2)`   | Discount rate applied (e.g., 0.20 = 20%)       |
| `discount_value`   | `NUMERIC(10,2)`  | Monetary value of discount applied             |
| `profit`           | `NUMERIC(10,2)`  | Net profit for the line item                   |
| `cogs`             | `NUMERIC(10,2)`  | Cost of goods sold                             |

---

### `raw_returns`

Staging table for return records.

| Column     | Data Type     | Description                              |
|------------|---------------|------------------------------------------|
| `returned` | `VARCHAR(10)` | Flag value — `'Yes'` indicates returned  |
| `order_id` | `VARCHAR(50)` | Order that was returned                  |

---

### `raw_shipping`

Staging table for shipping cost data.

| Column                  | Data Type       | Description                          |
|-------------------------|-----------------|--------------------------------------|
| `state`                 | `VARCHAR(50)`   | US state name                        |
| `shipping_cost_per_unit`| `NUMERIC(10,2)` | Average shipping cost per unit for this state |

---

## 🧩 Dimension Tables

### `dim_customer`

Stores unique customer information. Populated from `raw_orders`.

| Column          | Data Type     | Constraint  | Description                                    |
|-----------------|---------------|-------------|------------------------------------------------|
| `customer_id`   | `VARCHAR(15)` | PRIMARY KEY | Unique customer identifier                     |
| `customer_name` | `VARCHAR(50)` |             | Full customer name                             |
| `segment`       | `VARCHAR(15)` |             | Market segment: Consumer / Corporate / Home Office |

---

### `dim_product`

Stores unique product details. Populated from `raw_orders`.

| Column         | Data Type      | Constraint  | Description                                  |
|----------------|----------------|-------------|----------------------------------------------|
| `product_id`   | `VARCHAR(20)`  | PRIMARY KEY | Unique product identifier                    |
| `product_name` | `VARCHAR(150)` |             | Full product name/description                |
| `category`     | `VARCHAR(20)`  |             | High-level category: Furniture / Technology / Office Supplies |
| `sub_category` | `VARCHAR(20)`  |             | Sub-category (e.g., Chairs, Phones, Binders) |

---

### `dim_location`

Stores unique geographic locations. Uses a surrogate key for performance.

| Column        | Data Type     | Constraint         | Description                        |
|---------------|---------------|--------------------|------------------------------------|
| `location_id` | `SERIAL`      | PRIMARY KEY        | Auto-generated surrogate key       |
| `country`     | `VARCHAR(50)` |                    | Destination country                |
| `city`        | `VARCHAR(50)` |                    | Destination city                   |
| `state`       | `VARCHAR(50)` |                    | Destination state                  |
| `postal_code` | `VARCHAR(15)` |                    | Destination postal/ZIP code        |
| `region`      | `VARCHAR(50)` |                    | Sales region (West / East / Central / South) |

---

### `dim_shipping_cost`

Stores shipping cost per unit by state. Populated from `raw_shipping`.

| Column                   | Data Type       | Constraint  | Description                          |
|--------------------------|-----------------|-------------|--------------------------------------|
| `state`                  | `VARCHAR(50)`   | PRIMARY KEY | US state name                        |
| `shipping_cost_per_unit` | `NUMERIC(10,2)` |             | Average shipping cost per unit       |

---

## 📦 Fact Tables

### `fact_orders`

Core transactional fact table. **Grain: one row per order line item.**

| Column         | Data Type       | Constraint                             | Description                               |
|----------------|-----------------|----------------------------------------|-------------------------------------------|
| `fact_id`      | `SERIAL`        | PRIMARY KEY                            | Auto-generated surrogate fact key         |
| `order_id`     | `VARCHAR(50)`   | UNIQUE (business key)                  | Order identifier                          |
| `customer_id`  | `VARCHAR(15)`   | FK → `dim_customer(customer_id)`       | References customer dimension             |
| `product_id`   | `VARCHAR(16)`   | FK → `dim_product(product_id)`         | References product dimension              |
| `location_id`  | `INT`           | FK → `dim_location(location_id)`       | References location dimension             |
| `order_date`   | `DATE`          |                                        | Date order was placed                     |
| `ship_date`    | `DATE`          |                                        | Date order was shipped                    |
| `sales`        | `NUMERIC(10,2)` |                                        | Gross revenue for the order line          |
| `quantity`     | `INT`           |                                        | Number of units ordered                   |
| `discount`     | `NUMERIC(5,2)`  |                                        | Discount rate (e.g., 0.20)                |
| `discount_value`| `NUMERIC(10,2)`|                                        | Monetary discount amount                  |
| `profit`       | `NUMERIC(10,2)` |                                        | Net profit                                |
| `cogs`         | `NUMERIC(10,2)` |                                        | Cost of goods sold                        |

> ⚠️ **Note:** `order_id` is a UNIQUE business key. Because `fact_orders` is at line-item grain, return rate queries must use `COUNT(DISTINCT order_id)` to avoid double-counting.

---

### `fact_returns`

Secondary fact table capturing returned orders. **Grain: one row per returned order.**

| Column     | Data Type     | Constraint                           | Description                      |
|------------|---------------|--------------------------------------|----------------------------------|
| `order_id` | `VARCHAR(50)` | FK → `fact_orders(order_id)`         | Returned order identifier        |
| `returned` | `BOOLEAN`     |                                      | Always TRUE (filtered on insert) |

> 💡 **Design Note:** Returns are stored in a separate fact table (not as a flag in `fact_orders`) to keep the fact grain clean and allow future extension — e.g., storing `return_date`, `return_reason`, or `refund_amount`.

---

## 📐 Schema Diagram (Logical)

```
                    ┌─────────────────┐
                    │  dim_customer   │
                    │ PK: customer_id │
                    └────────┬────────┘
                             │
┌──────────────┐    ┌────────▼────────┐    ┌─────────────────┐
│ dim_product  │    │   fact_orders   │    │  dim_location   │
│ PK:product_id├────► PK: fact_id     ◄────┤ PK: location_id │
└──────────────┘    │ FK: customer_id │    └────────┬────────┘
                    │ FK: product_id  │             │
                    │ FK: location_id │    ┌────────▼──────────────┐
                    │ FK: order_id ──►│    │  dim_shipping_cost    │
                    └────────┬────────┘    │  PK: state            │
                             │             └───────────────────────┘
                    ┌────────▼────────┐
                    │  fact_returns   │
                    │ FK: order_id    │
                    └─────────────────┘
```

---

## 📋 Glossary

| Term              | Definition                                                                 |
|-------------------|----------------------------------------------------------------------------|
| **Return Rate**   | `COUNT(DISTINCT returned orders) / COUNT(DISTINCT total orders)`           |
| **COGS**          | Cost of Goods Sold — the direct cost to produce/acquire the product        |
| **Profit**        | `Sales - COGS - Discount Value`                                            |
| **Delivery Duration** | Number of days between `order_date` and `ship_date`                   |
| **Surrogate Key** | System-generated key (e.g., SERIAL) used for warehouse joins               |
| **Business Key**  | Natural identifier from the source system (e.g., `order_id`, `customer_id`) |
| **Star Schema**   | Data warehouse design where fact tables reference dimension tables          |
| **ETL**           | Extract, Transform, Load — the pipeline for moving data into the warehouse |
| **Idempotent**    | A process that produces the same result even if run multiple times         |
