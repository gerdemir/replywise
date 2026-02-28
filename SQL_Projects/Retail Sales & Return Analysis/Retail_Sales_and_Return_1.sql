-- Create new table for orders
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
FROM raw_orders
ON CONFLICT (customer_id) DO NOTHING;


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
FROM raw_orders
ON CONFLICT (product_id) DO NOTHING;


INSERT INTO dim_location (
    country,
    city,
    state,
    postal_code,
    region
)
SELECT DISTINCT
    country,
    city,
    state,
    postal_code,
    region
FROM raw_orders;


SELECT COUNT(*) FROM dim_customer;
SELECT COUNT(*) FROM dim_product;
SELECT COUNT(*) FROM dim_location;


SELECT COUNT(*) 
FROM raw_orders r
JOIN dim_location l
ON r.country = l.country
AND r.city = l.city
AND r.state = l.state
AND r.postal_code = l.postal_code
AND r.region = l.region;

SELECT COUNT(*) FROM raw_orders;


INSERT INTO fact_orders (
    order_id,
    customer_id,
    product_id,
    location_id,
    order_date,
    ship_date,
    sales,
    quantity,
    discount,
    discount_value,
    profit,
    cogs
)

SELECT
    r.order_id,
    r.customer_id,
    r.product_id,
    l.location_id,
    r.order_date,
    r.ship_date,
    r.sales,
    r.quantity,
    r.discount,
    r.discount_value,
    r.profit,
    r.cogs
FROM raw_orders r
JOIN dim_location l
    ON r.country = l.country
    AND r.city = l.city
    AND r.state = l.state
    AND r.postal_code = l.postal_code
    AND r.region = l.region;


SELECT COUNT(*) FROM fact_orders;

CREATE TABLE raw_returns(
				returned VARCHAR(10),
    			order_id VARCHAR(50)
);

INSERT INTO fact_returns (order_id)
SELECT DISTINCT
    order_id
FROM raw_returns
WHERE returned = 'Yes';

SELECT COUNT(*) FROM fact_returns;

SELECT returned, COUNT(*)
FROM raw_returns
GROUP BY returned;

-- Return Rate
-- Numerator: Distinct returned orders
-- Denominator: Distinct total orders
SELECT
    (SELECT COUNT(DISTINCT order_id) FROM fact_returns) * 1.0
    /
    (SELECT COUNT(DISTINCT order_id) FROM fact_orders) AS return_rate;


-- Return Rate by Region
-- Numerator: Distinct returned orders
-- Denominator: Distinct total orders
-- DISTINCT is required because fact_orders is at line-item grain
SELECT
    l.region,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
GROUP BY l.region
ORDER BY return_rate DESC;


-- Return Rate by Category for West region
-- DISTINCT is required because fact_orders is at line-item grain
SELECT
    p.category,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
JOIN dim_product p
    ON f.product_id = p.product_id
WHERE l.region = 'West'
GROUP BY p.category
ORDER BY return_rate DESC;


-- Return Rate by City in West region
-- Showing total orders to evaluate statistical reliability
SELECT
    l.city,
    COUNT(DISTINCT f.order_id) AS total_orders,
    COUNT(DISTINCT r.order_id) AS returned_orders,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
WHERE l.region = 'West'
GROUP BY l.city
ORDER BY return_rate DESC;


-- Return Rate by City in West region
-- Only cities with at least 20 orders (to ensure reliability)
SELECT
    l.city,
    COUNT(DISTINCT f.order_id) AS total_orders,
    COUNT(DISTINCT r.order_id) AS returned_orders,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
WHERE l.region = 'West'
GROUP BY l.city
HAVING COUNT(DISTINCT f.order_id) >= 20
ORDER BY return_rate DESC;
/*
West region’s higher return rate appears to be driven primarily by Los Angeles, 
which has both high order volume and elevated return rate. 
Smaller cities show volatility due to low order counts.
*/


-- Return Rate by Category in Los Angeles (West region)
-- DISTINCT used because fact_orders is at line-item grain
SELECT
    p.category,
    COUNT(DISTINCT f.order_id) AS total_orders,
    COUNT(DISTINCT r.order_id) AS returned_orders,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
JOIN dim_product p
    ON f.product_id = p.product_id
WHERE l.region = 'West'
	AND l.city = 'Los Angeles'
GROUP BY p.category
ORDER BY return_rate DESC;
/*
The elevated return rate in the West region appears to be primarily 
driven by Los Angeles, particularly within the Furniture category. 
This suggests potential product quality, handling, or 
logistics issues specific to this category in that city.
*/


-- Which region generates the highest total profit?
SELECT 
    l.region,
    SUM(f.profit) AS sum_of_profit
FROM fact_orders f
JOIN dim_location l
    ON f.location_id = l.location_id
GROUP BY l.region
ORDER BY sum_of_profit DESC;
/*
West appears to be a high-performing region in terms of revenue and profit, 
which may naturally increase return volume. However, 
the elevated return rate suggests potential operational or
product-specific risks that should be further investigated.
*/


-- Total Orders by Region (order-level comparison)
SELECT
    l.region,
    COUNT(DISTINCT f.order_id) AS total_orders
FROM fact_orders f
JOIN dim_location l
    ON f.location_id = l.location_id
GROUP BY l.region
ORDER BY total_orders DESC;
/*
West has the highest order volume and total profit, 
which partially explains higher return volume. 
However, since the return rate itself is also elevated, 
this suggests region-specific operational or 
product-related issues beyond just scale effects.
*/


-- Average Profit per Order by Region
SELECT
    l.region,
    SUM(f.profit) 
        /
    COUNT(DISTINCT f.order_id) AS avg_profit_per_order
FROM fact_orders f
JOIN dim_location l
    ON f.location_id = l.location_id
GROUP BY l.region
ORDER BY avg_profit_per_order DESC;
/*
Although the West region shows the highest return rate, 
it also generates the highest profit per order and overall volume.
This suggests that while operational risks exist, 
the region remains financially strong. 
Further investigation should focus on reducing returns
without compromising sales performance.
*/

/*
I would recommend conducting a focused root cause analysis
in the West region, particularly in Los Angeles and 
the Furniture category. Collecting structured 
return reasons and customer feedback would 
help identify whether the issue is product quality, logistics damage, 
or expectation mismatch. Based on those insights, we could implement targeted corrective actions.
*/


-- Raw shipping cost table (staging)
CREATE TABLE raw_shipping (
    state VARCHAR(50),
    shipping_cost_per_unit NUMERIC(10,2)
);


INSERT INTO dim_shipping_cost (state, shipping_cost_per_unit)
SELECT DISTINCT
    state,
    shipping_cost_per_unit
FROM raw_shipping
ON CONFLICT (state) DO NOTHING;


-- Average Shipping Cost per Order by Region
SELECT
    l.region,
    AVG(s.shipping_cost_per_unit) AS avg_shipping_cost
FROM fact_orders f
JOIN dim_location l
    ON f.location_id = l.location_id
LEFT JOIN dim_shipping_cost s
    ON l.state = s.state
GROUP BY l.region
ORDER BY avg_shipping_cost DESC;
/*
Although the West region has a high return rate, it does not have the highest average shipping cost. 
This suggests that shipping cost alone may not be the primary driver of returns.
*/


-- Average Shipping Cost per Returned Order by Region
SELECT
    l.region,
    AVG(s.shipping_cost_per_unit) AS avg_shipping_cost_returned_orders
FROM (
    SELECT DISTINCT
        f.order_id,
        f.location_id
    FROM fact_orders f
    JOIN fact_returns r
        ON f.order_id = r.order_id
) returned_orders
JOIN dim_location l
    ON returned_orders.location_id = l.location_id
LEFT JOIN dim_shipping_cost s
    ON l.state = s.state
GROUP BY l.region
ORDER BY avg_shipping_cost_returned_orders DESC;
/*
The analysis shows that while Central has slightly higher shipping costs for returned orders,
West has the highest return rate. 
Therefore, shipping cost does not appear to be the primary driver of returns in the West region.
*/


-- Average delivery duration for returned vs non-returned orders
SELECT
    CASE 
        WHEN r.order_id IS NOT NULL THEN 'Returned'
        ELSE 'Not Returned'
    END AS return_status,
    AVG(delivery_days) AS avg_delivery_duration
FROM (
    SELECT DISTINCT
        f.order_id,
        (f.ship_date - f.order_date) AS delivery_days
    FROM fact_orders f
) order_level
LEFT JOIN fact_returns r
    ON order_level.order_id = r.order_id
GROUP BY return_status;
/*
Late delivery → increased returns
The hypothesis is not supported by this data.
*/


-- Return rate by sub-category
-- Los Angeles, Furniture only
SELECT
    p.sub_category,
    COUNT(DISTINCT f.order_id) AS total_orders,
    COUNT(DISTINCT r.order_id) AS returned_orders,
    COUNT(DISTINCT r.order_id) * 1.0
        /
    COUNT(DISTINCT f.order_id) AS return_rate
FROM fact_orders f
LEFT JOIN fact_returns r
    ON f.order_id = r.order_id
JOIN dim_location l
    ON f.location_id = l.location_id
JOIN dim_product p
    ON f.product_id = p.product_id
WHERE l.region = 'West'
  AND l.city = 'Los Angeles'
  AND p.category = 'Furniture'
GROUP BY p.sub_category
ORDER BY return_rate DESC;
/*
The elevated return rate in the West region is primarily driven by 
Los Angeles, specifically within the Furniture category. 
A deeper drill-down shows that Chairs and 
Tables have significantly higher return rates. This suggests potential product quality or 
handling issues in those sub-categories rather than logistics-related causes.
*/
