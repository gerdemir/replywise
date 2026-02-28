CREATE DATABASE retail_sales_return_analyis;

CREATE TABLE dim_customer (
				customer_id VARCHAR(15) PRIMARY KEY,
				customer_name VARCHAR(50),
				segment VARCHAR(15)
);


CREATE TABLE dim_product (
				product_id VARCHAR(20) PRIMARY KEY,
				product_name VARCHAR(150),
				category VARCHAR(20),
				sub_category VARCHAR(20)
);


-- Dimension table for storing location details.
-- A surrogate key (location_id) is used for performance and normalization purposes.
-- This prevents redundancy in the fact table and ensures easier updates.
CREATE TABLE dim_location (
			    location_id SERIAL PRIMARY KEY,
			    country VARCHAR(50),
			    city VARCHAR(50),
			    state VARCHAR(50),
			    postal_code VARCHAR(15),
			    region VARCHAR(50)
);


-- Dimension table for shipping cost by state.
-- Used to analyze operational cost differences across regions.
CREATE TABLE dim_shipping_cost (
			    state VARCHAR(50) PRIMARY KEY,
			    shipping_cost_per_unit NUMERIC(10,2)
);


-- Fact table storing transactional sales data.
-- Surrogate key (fact_id) is used for warehouse design.
-- Foreign keys reference dimension tables.
CREATE TABLE fact_orders (
			    fact_id SERIAL PRIMARY KEY,
			    order_id VARCHAR(50),
			
			    customer_id VARCHAR(15) REFERENCES dim_customer(customer_id),
			    product_id VARCHAR(16) REFERENCES dim_product(product_id),
			    location_id INT REFERENCES dim_location(location_id),
			
			    order_date DATE,
			    ship_date DATE,
			
			    sales NUMERIC(10,2),
			    quantity INT,
			    discount NUMERIC(5,2),
			    discount_value NUMERIC(10,2),
			    profit NUMERIC(10,2),
			    cogs NUMERIC(10,2)
);

-- Make order_id a UNIQUE business key.
ALTER TABLE fact_orders
ADD CONSTRAINT unique_order_id UNIQUE(order_id);

/* 
The returns information is stored in a separate fact table 
instead of adding a boolean flag in fact_orders.
This design keeps the fact grain clean (1 row = 1 order transaction)
and allows future extension (e.g., return_date, return_reason, return_amount).
It also follows best practices for scalable data warehouse modeling.
*/

CREATE TABLE fact_returns (
				order_id VARCHAR(50) REFERENCES fact_orders(order_id),
				returned BOOLEAN
);



CREATE TABLE raw_orders (
			    row_id INT,
			    order_id VARCHAR(50),
			    order_date DATE,
			    ship_date DATE,
			    delivery_duration INT,
			    ship_mode VARCHAR(50),
			    customer_id VARCHAR(15),
			    customer_name VARCHAR(100),
			    segment VARCHAR(50),
			    country VARCHAR(50),
			    city VARCHAR(50),
			    state VARCHAR(50),
			    postal_code VARCHAR(20),
			    region VARCHAR(50),
			    product_id VARCHAR(20),
			    category VARCHAR(50),
			    sub_category VARCHAR(50),
			    product_name VARCHAR(150),
			    sales NUMERIC(10,2),
			    quantity INT,
			    discount NUMERIC(5,2),
			    discount_value NUMERIC(10,2),
			    profit NUMERIC(10,2),
			    cogs NUMERIC(10,2)
);


INSERT INTO dim_customer (customer_id, customer_name, segment)
SELECT DISTINCT
		    customer_id,
		    customer_name,
		    segment
FROM raw_orders;

SELECT COUNT(*) FROM dim_customer;



TRUNCATE dim_product;



INSERT INTO dim_product (
    product_id,
    product_name,
    category,
    sub_category
)
SELECT DISTINCT
    product_id,
    product_name,
    category,
    sub_category
FROM raw_orders;

SELECT COUNT(*) FROM dim_product;



