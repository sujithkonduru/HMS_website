
const express = require("express");
const router = express.Router();

const { pool, Ipool } = require("../../DB/psql");


router.get("/pharmacy/products", async (req, res) => {
    const traceId = `PHARMACY-SEARCH-${Date.now()}`;

    try {
        const {
            organizationId,
            search = "",
            locationId,
            limit = 30
        } = req.query;

        if (!organizationId) {
            return res.status(400).json({
                success: false,
                message: "Organization ID is required"
            });
        }

        // 1. Get linked inventory organization
        const mapping = await pool.query(
            `
            SELECT external_organization_id
            FROM hms.organization_integrations
            WHERE organization_id = $1
              AND integration_type = 'INVENTORY'
              AND is_active = TRUE
            `,
            [organizationId]
        );

        if (!mapping.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Medical inventory organization is not configured"
            });
        }

        const inventoryOrganizationId =
            mapping.rows[0].external_organization_id;

        // 2. Validate pharmacy location if provided
        if (locationId) {
            const locationCheck = await Ipool.query(
                `
                SELECT id
                FROM public.inventory_locations
                WHERE id = $1
                  AND organization_id = $2
                  AND is_active = TRUE
                `,
                [locationId, inventoryOrganizationId]
            );

            if (!locationCheck.rows.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid pharmacy location"
                });
            }
        }

        // 3. Search active products with available batches
        const parsedLimit = Math.min(
            Math.max(parseInt(limit, 10) || 30, 1),
            100
        );

        const searchTerm = `%${String(search).trim()}%`;

        const result = await Ipool.query(
            `
            SELECT
                p.id AS product_id,
                p.name,
                p.description,
                p.sku,
                p.barcode,
                p.unit,
                p.manufacturer,
                p.has_expiry,

                c.name AS category_name,

                b.id AS batch_id,
                b.batch_number,
                b.expiry_date,
                b.selling_price,

                l.id AS location_id,
                l.name AS location_name,

                COALESCE(s.quantity, 0) AS available_stock

            FROM public.products p

            LEFT JOIN public.categories c
                ON c.id = p.category_id
               AND c.organization_id = p.organization_id

            LEFT JOIN public.inventory_stock s
                ON s.product_id = p.id
               AND s.organization_id = p.organization_id
               AND s.quantity > 0

            LEFT JOIN public.product_batches b
                ON b.id = s.batch_id
               AND b.product_id = p.id
               AND b.organization_id = p.organization_id

            LEFT JOIN public.inventory_locations l
                ON l.id = s.location_id
               AND l.organization_id = s.organization_id
               AND l.is_active = TRUE

            WHERE p.organization_id = $1
              AND p.is_active = TRUE
              AND (
                    $2 = ''
                    OR p.name ILIKE $3
                    OR p.sku ILIKE $3
                    OR p.barcode ILIKE $3
                    OR p.manufacturer ILIKE $3
                  )
              AND (
                    $4::uuid IS NULL
                    OR l.id = $4
                  )
              AND (
                    b.id IS NULL
                    OR b.expiry_date IS NULL
                    OR b.expiry_date >= CURRENT_DATE
                  )

            ORDER BY p.name, b.expiry_date ASC NULLS LAST

            LIMIT $5
            `,
            [
                inventoryOrganizationId,
                String(search).trim(),
                searchTerm,
                locationId || null,
                parsedLimit
            ]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            products: result.rows,
            message: "Pharmacy products retrieved successfully"
        });

    } catch (error) {
        console.error("Pharmacy product search error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve pharmacy products",
            trace_id: traceId
        });
    }
});

module.exports = router;
