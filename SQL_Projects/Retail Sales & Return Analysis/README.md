# 🛒 Retail Sales & Return Analysis

A data warehouse project analyzing retail order transactions, product returns, shipping costs, and regional performance using **PostgreSQL** and **Power BI**.

---

## 📁 Project Structure

```
Retail-Return/
├── Retail_Sales_and_Return_0.sql       # Schema creation & initial data load
├── Retail_Sales_and_Return_1.sql       # ETL logic & analytical queries
├── Orders.csv                          # Raw orders data (~2.4 MB)
├── Return.csv                          # Raw returns data
├── Shipping Cost.csv                   # Shipping cost per state
├── Retail Sales and Return Analysis.pbix  # Power BI dashboard (main)
└── retail.pbix                         # Power BI dashboard (alternate)
```

---

## 🗄️ Database Schema

The project follows a **Star Schema** (Data Warehouse) design pattern.

### Dimension Tables

| Table               | Primary Key     | Description                              |
|---------------------|-----------------|------------------------------------------|
| `dim_customer`      | `customer_id`   | Customer name and segment (Consumer, Corporate, Home Office) |
| `dim_product`       | `product_id`    | Product name, category, and sub-category |
| `dim_location`      | `location_id`   | Country, city, state, postal code, region |
| `dim_shipping_cost` | `state`         | Shipping cost per unit by state          |

### Fact Tables

| Table          | Grain                  | Description                                          |
|----------------|------------------------|------------------------------------------------------|
| `fact_orders`  | One row per order line | Sales, quantity, discount, profit, COGS per order    |
| `fact_returns` | One row per returned order | Links returned order IDs to the orders fact table |

### Staging / Raw Tables

| Table          | Purpose                                              |
|----------------|------------------------------------------------------|
| `raw_orders`   | Staging table for loading raw CSV order data         |
| `raw_returns`  | Staging table for loading raw CSV return data        |
| `raw_shipping` | Staging table for loading raw shipping cost data     |

---

## 🔄 ETL Pipeline (Execution Order)

Run the SQL files in the following order:

### Step 1 — `Retail_Sales_and_Return_0.sql`
1. Creates the database `retail_sales_return_analyis`
2. Creates all dimension tables and fact tables
3. Creates the `raw_orders` staging table
4. Populates `dim_customer` and `dim_product` from `raw_orders`

### Step 2 — `Retail_Sales_and_Return_1.sql`
1. Recreates `raw_orders` (if needed) and loads fresh data
2. Loads `dim_customer`, `dim_product`, `dim_location` using `ON CONFLICT DO NOTHING`
3. Validates row counts across staging and dimension tables
4. Inserts into `fact_orders` by joining `raw_orders` with `dim_location`
5. Creates `raw_returns` staging table and inserts into `fact_returns`
6. Runs all analytical queries

---

## 📊 Analytical Queries

The following business questions are answered in `Retail_Sales_and_Return_1.sql`:

| # | Analysis                                              | Key Metric              |
|---|-------------------------------------------------------|-------------------------|
| 1 | **Overall Return Rate**                               | % of returned orders    |
| 2 | **Return Rate by Region**                             | Region-level comparison |
| 3 | **Return Rate by Category (West region)**             | Category breakdown      |
| 4 | **Return Rate by City in West region**                | City-level drill-down   |
| 5 | **Return Rate by City (min. 20 orders)**              | Statistically reliable  |
| 6 | **Return Rate by Category — Los Angeles only**        | City + category focus   |
| 7 | **Total Profit by Region**                            | SUM(profit)             |
| 8 | **Total Orders by Region**                            | COUNT(DISTINCT order_id)|
| 9 | **Average Profit per Order by Region**                | profit / order count    |
|10 | **Average Shipping Cost per Order by Region**         | AVG(shipping_cost)      |
|11 | **Shipping Cost for Returned Orders by Region**       | Cost impact analysis    |
|12 | **Avg. Delivery Duration — Returned vs. Not Returned**| Delivery impact on returns |
|13 | **Return Rate by Sub-Category (LA, Furniture only)**  | Sub-category deep dive  |

---

## 🔍 Key Findings

- **West region** has the **highest return rate** among all regions.
- The elevated West return rate is **primarily driven by Los Angeles**.
- Within Los Angeles, **Furniture** is the highest-return category.
- At sub-category level, **Chairs and Tables** show the highest return rates in LA/Furniture.
- **Shipping cost** does NOT appear to be the primary driver of returns in the West.
- **Delivery duration** does NOT significantly correlate with return likelihood.
- Despite the high return rate, the **West region remains the most profitable**, generating the highest total profit and profit per order.

> 💡 **Recommendation:** Conduct a root cause analysis focused on the West region, specifically Los Angeles and the Furniture category. Collecting structured return reasons (quality, logistics, expectation mismatch) would enable targeted corrective action.

---

## 🛠️ Tech Stack

| Tool        | Purpose                        |
|-------------|-------------------------------|
| PostgreSQL  | Relational database engine, Schema design, ETL, analytics |
| Power BI    | Interactive dashboards (`.pbix`) |
| CSV         | Raw data source files          |

---

## ▶️ How to Run

### Prerequisites
- PostgreSQL 13+ installed
- A PostgreSQL client (e.g., pgAdmin, DBeaver, or `psql` CLI)

### Steps

1. **Open** your PostgreSQL client.
2. **Run** `Retail_Sales_and_Return_0.sql` to set up the schema.
3. **Import** `Orders.csv` into the `raw_orders` table:
   ```sql
   COPY raw_orders FROM '/path/to/Orders.csv' DELIMITER ',' CSV HEADER;
   ```
4. **Import** `Return.csv` into the `raw_returns` table:
   ```sql
   COPY raw_returns FROM '/path/to/Return.csv' DELIMITER ',' CSV HEADER;
   ```
5. **Import** `Shipping Cost.csv` into the `raw_shipping` table:
   ```sql
   COPY raw_shipping FROM '/path/to/Shipping Cost.csv' DELIMITER ',' CSV HEADER;
   ```
6. **Run** `Retail_Sales_and_Return_1.sql` to execute the ETL and analytical queries.
7. **Open** `Retail Sales and Return Analysis.pbix` in Power BI Desktop to view the dashboard.

---

## 📌 Design Decisions

- **Separate `fact_returns` table** instead of a boolean flag in `fact_orders` — keeps the fact table at a clean order-line grain and allows future extension (return date, reason, refund amount).
- **Surrogate key (`location_id`)** in `dim_location` — prevents redundancy and improves join performance.
- **`ON CONFLICT DO NOTHING`** in dimension inserts — makes the ETL idempotent (safe to re-run).
- **`DISTINCT` in return rate calculations** — required because `fact_orders` is at line-item grain; without it, multi-line orders would inflate the denominator.

---

## Acknowledgments

- **Data Source:** [Kaggle](https://www.kaggle.com/datasets/kunalmalviya06/retail-sales-returns-and-shipping-dataset)