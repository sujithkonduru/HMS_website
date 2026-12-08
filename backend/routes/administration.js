const express=require("express")
const router=express.Router()
const {redis}=require("../DB/redis")
const {pool}=require("../DB/psql")
router.get("/get/master", rateLimiter, async (req, res) => {
  const { type, organization_id } = req.query;

  try {
    const cleanType = type?.trim().toLowerCase();

    const queries = {
      departments: `
        SELECT id, organization_id, department_code, name,
               description, is_clinical, is_active, created_at, updated_at
        FROM hms.departments
        WHERE ($1::uuid IS NULL OR organization_id = $1)
          AND is_active = TRUE
        ORDER BY name ASC
      `,

      designations: `
        SELECT id, organization_id, designation_code, name,
               description, is_active, created_at, updated_at
        FROM hms.designations
        WHERE ($1::uuid IS NULL OR organization_id = $1)
          AND is_active = TRUE
        ORDER BY name ASC
      `,

      roles: `
        SELECT id, organization_id, role_code, name, description,
               is_system_role, created_at
        FROM hms.roles
        WHERE ($1::uuid IS NULL OR organization_id = $1)
        ORDER BY name ASC
      `,
    };

    if (cleanType && !queries[cleanType]) {
      return res.status(400).json({
        message: "Invalid type. Use departments, designations, or roles.",
      });
    }

    if (organization_id) {
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (!uuidRegex.test(organization_id)) {
        return res.status(400).json({
          message: "Invalid organization_id. A valid UUID is required.",
        });
      }
    }

    // If type is specified, return only that category.
    if (cleanType) {
      const result = await pool.query(queries[cleanType], [
        organization_id || null,
      ]);

      return res.status(200).json({
        message: `${cleanType} retrieved successfully.`,
        count: result.rows.length,
        data: result.rows,
      });
    }

    // If type is omitted, return all categories.
    const [departments, designations, roles] = await Promise.all([
      pool.query(queries.departments, [organization_id || null]),
      pool.query(queries.designations, [organization_id || null]),
      pool.query(queries.roles, [organization_id || null]),
    ]);

    return res.status(200).json({
      message: "All master data retrieved successfully.",
      data: {
        departments: departments.rows,
        designations: designations.rows,
        roles: roles.rows,
      },
      counts: {
        departments: departments.rows.length,
        designations: designations.rows.length,
        roles: roles.rows.length,
      },
    });
  } catch (error) {
    console.error("Get master data error:", error);

    return res.status(500).json({
      message: "Failed to retrieve master data.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});
router.post("/add/master", rateLimiter, async (req, res) => {
  const {
    type,
    organization_id,
    code,
    name,
    description = null,
    is_clinical = false,
  } = req.body;

  if (!type || !organization_id || !code || !name) {
    return res.status(400).json({
      message: "Type, organization_id, code, and name are required.",
    });
  }

  const cleanType = String(type).trim().toLowerCase();
  const cleanCode = String(code).trim();
  const cleanName = String(name).trim();
  const cleanDescription = description
    ? String(description).trim()
    : null;

  if (!["department", "designation", "role"].includes(cleanType)) {
    return res.status(400).json({
      message: "Invalid type. Use department, designation, or role.",
    });
  }

  try {
    const organization = await pool.query(
      `SELECT id FROM hms.organizations WHERE id = $1`,
      [organization_id]
    );

    if (organization.rowCount === 0) {
      return res.status(400).json({
        message: "Organization not found.",
      });
    }

    let result;

    if (cleanType === "department") {
      result = await pool.query(
        `
          INSERT INTO hms.departments (
            organization_id, department_code, name,
            description, is_clinical, is_active
          )
          VALUES ($1, $2, $3, $4, $5, TRUE)
          RETURNING *
        `,
        [
          organization_id,
          cleanCode,
          cleanName,
          cleanDescription,
          is_clinical === true,
        ]
      );
    } else if (cleanType === "designation") {
      result = await pool.query(
        `
          INSERT INTO hms.designations (
            organization_id, designation_code, name,
            description, is_active
          )
          VALUES ($1, $2, $3, $4, TRUE)
          RETURNING *
        `,
        [organization_id, cleanCode, cleanName, cleanDescription]
      );
    } else {
      result = await pool.query(
        `
          INSERT INTO hms.roles (
            organization_id, role_code, name, description
          )
          VALUES ($1, $2, $3, $4)
          RETURNING *
        `,
        [organization_id, cleanCode, cleanName, cleanDescription]
      );
    }

    return res.status(201).json({
      message: `${cleanType} created successfully.`,
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "That code or name already exists for this organization.",
      });
    }

    console.error("Add master data error:", error);

    return res.status(500).json({
      message: "Failed to create master data.",
    });
  }
});
router.delete("/delete/master", rateLimiter, async (req, res) => {
  const { type, id, organization_id } = req.body;

  if (!type || !id || !organization_id) {
    return res.status(400).json({
      message: "Type, ID, and organization_id are required.",
    });
  }

  const cleanType = String(type).trim().toLowerCase();

  if (!["department", "designation", "role"].includes(cleanType)) {
    return res.status(400).json({
      message: "Invalid type. Use department, designation, or role.",
    });
  }

  if (cleanType === "role") {
    return res.status(400).json({
      message:
        "Roles do not currently have an active-status column. Define a role deactivation policy before modifying them.",
    });
  }

  try {
    const table =
      cleanType === "department"
        ? "hms.departments"
        : "hms.designations";

    const result = await pool.query(
      `
        UPDATE ${table}
        SET is_active = FALSE,
            updated_at = NOW()
        WHERE id = $1
          AND organization_id = $2
          AND is_active = TRUE
        RETURNING id, organization_id, name, is_active
      `,
      [id, organization_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: `${cleanType} not found or already inactive.`,
      });
    }

    return res.status(200).json({
      message: `${cleanType} deactivated successfully.`,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Delete master data error:", error);

    return res.status(500).json({
      message: "Failed to deactivate master data.",
    });
  }
});
module.exports=router