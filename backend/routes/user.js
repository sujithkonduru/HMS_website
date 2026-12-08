const express=require("express")
const router=express.Router()
const {redis}=require("../DB/redis")
const {pool}=require("../DB/psql")
// const rateLimiter=require("./rateLimiter")
const sendEmail=require("../supports/email")
const {createJwt,veriftJWT}=require("../supports/jwt")
const bcrypt =require("bcrypt")

async function CreateSendOTP(email) {
    const otp=Math.floor(100000 + Math.random() * 900000)
    console.log("otp=",otp)
        await redis.set(`otp:${email}`, otp, "EX", 300)
          await sendEmail(
  email,
  "OTP Verification – IRCS",
  `Hello,

Your One-Time Password (OTP) for verification is:

${otp}

This OTP is valid for 5 minutes. Please do not share this OTP with anyone.

If you did not request this verification, please ignore this email.

Regards,
Stackenzo `
);;
          return true
}

router.post("/createEmployee", async (req, res) => {
  const {
    organization_id,
    employee_code = null,
    username,
    email,
    phone = null,
    display_name,
    password,
    branch_ids,
    department_id,
      designation_id,

    role_id,
    must_change_password = true
  } = req.body;

  // =====================================================
  // 1. BASIC VALIDATION
  // =====================================================

  if (
    !organization_id ||
    !username ||
    !display_name ||
    !email ||
    !password ||
    !department_id ||
    !role_id ||!  designation_id||
    !Array.isArray(branch_ids) ||
    branch_ids.length === 0
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Organization, username, display name, email, password, branch_ids, department and role are required."
    });
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    !uuidRegex.test(organization_id) ||
    !uuidRegex.test(department_id) ||
    !uuidRegex.test(designation_id)||
    !uuidRegex.test(role_id)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid organization, department or role or designation_id UUID."
    });
  }

  const normalizedUsername = String(username).trim();
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedName = String(display_name).trim();
  const normalizedPhone = phone ? String(phone).trim() : null;
  const normalizedEmployeeCode = employee_code
    ? String(employee_code).trim()
    : null;

  if (!normalizedUsername || !normalizedName) {
    return res.status(400).json({
      success: false,
      message: "Username and display name cannot be empty."
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid email address."
    });
  }

  if (String(password).length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must contain at least 8 characters."
    });
  }

  if (typeof must_change_password !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "must_change_password must be a boolean."
    });
  }

  // =====================================================
  // 2. VALIDATE BRANCH ASSIGNMENTS
  // =====================================================

  const normalizedBranches = [];
  const seenBranches = new Set();

  for (const item of branch_ids) {
    if (
      !item ||
      !uuidRegex.test(item.branch_id) ||
      typeof item.is_primary !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Each branch must contain a valid branch_id and boolean is_primary."
      });
    }

    if (seenBranches.has(item.branch_id)) {
      return res.status(400).json({
        success: false,
        message: "Duplicate branch assignments are not allowed."
      });
    }

    seenBranches.add(item.branch_id);

    normalizedBranches.push({
      branch_id: item.branch_id,
      is_primary: item.is_primary
    });
  }

  const primaryBranches = normalizedBranches.filter(
    branch => branch.is_primary
  );

  if (primaryBranches.length !== 1) {
    return res.status(400).json({
      success: false,
      message: "Exactly one primary branch must be assigned."
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    console.log("========================================");
    console.log("CREATE HMS EMPLOYEE");
    console.log("Organization:", organization_id);
    console.log("Username:", normalizedUsername);
    console.log("Branches:", normalizedBranches);
    console.log("========================================");

    // =====================================================
    // 3. VALIDATE ORGANIZATION
    // =====================================================

    const organizationResult = await client.query(
      `
        SELECT id, name
        FROM hms.organizations
        WHERE id = $1
          AND is_active = TRUE
        FOR SHARE
      `,
      [organization_id]
    );

    if (organizationResult.rowCount === 0) {
      throw Object.assign(
        new Error("Organization not found or inactive."),
        { statusCode: 400 }
      );
    }

    // =====================================================
    // 4. CHECK DUPLICATE USER
    // =====================================================

    const existingUser = await client.query(
      `
        SELECT id
        FROM hms.users
        WHERE organization_id = $1
          AND (
            LOWER(username) = LOWER($2)
            OR LOWER(email) = LOWER($3)
            OR (
              $4::varchar IS NOT NULL
              AND employee_code = $4
            )
          )
        LIMIT 1
      `,
      [
        organization_id,
        normalizedUsername,
        normalizedEmail,
        normalizedEmployeeCode
      ]
    );

    if (existingUser.rowCount > 0) {
      throw Object.assign(
        new Error(
          "Username, email or employee code already exists in this organization."
        ),
        { statusCode: 409 }
      );
    }

    // =====================================================
    // 5. VALIDATE ALL BRANCHES
    // =====================================================

    const branchIds = normalizedBranches.map(
      branch => branch.branch_id
    );

    const branchResult = await client.query(
      `
        SELECT id, name, branch_code
        FROM hms.branches
        WHERE organization_id = $1
          AND id = ANY($2::uuid[])
          AND is_active = TRUE
        FOR SHARE
      `,
      [organization_id, branchIds]
    );

    if (branchResult.rowCount !== branchIds.length) {
      throw Object.assign(
        new Error(
          "One or more branches are invalid, inactive or belong to another organization."
        ),
        { statusCode: 400 }
      );
    }

    // =====================================================
    // 6. VALIDATE DEPARTMENT
    // =====================================================

    const departmentResult = await client.query(
      `
        SELECT id, name
        FROM hms.departments
        WHERE id = $1
          AND organization_id = $2
          AND is_active = TRUE
        FOR SHARE
      `,
      [department_id, organization_id]
    );

    if (departmentResult.rowCount === 0) {
      throw Object.assign(
        new Error(
          "Department not found, inactive or belongs to another organization."
        ),
        { statusCode: 400 }
      );
    }
const designationResult = await client.query(
  `
    SELECT id, name
    FROM hms.designations
    WHERE id = $1
      AND organization_id = $2
      AND is_active = TRUE
    FOR SHARE
  `,
  [designation_id, organization_id]
);

if (designationResult.rowCount === 0) {
  throw Object.assign(
    new Error("Designation not found, inactive or belongs to another organization."),
    { statusCode: 400 }
  );
}
    // =====================================================
    // 7. VALIDATE ROLE
    // =====================================================

    const roleResult = await client.query(
      `
        SELECT id, name
        FROM hms.roles
        WHERE id = $1
          AND organization_id = $2
        FOR SHARE
      `,
      [role_id, organization_id]
    );

    if (roleResult.rowCount === 0) {
      throw Object.assign(
        new Error(
          "Role not found or does not belong to this organization."
        ),
        { statusCode: 400 }
      );
    }

    // =====================================================
    // 8. HASH PASSWORD
    // =====================================================

    const passwordHash = await bcrypt.hash(password, 12);

    // =====================================================
    // 9. CREATE USER
    // =====================================================

    // Registration always starts as pending.
    // OTP verification will activate the account.

    const userResult = await client.query(
      `
        INSERT INTO hms.users (
          organization_id,
          employee_code,
          username,
          email,
          phone,
          password_hash,
          display_name,
          designation_id,
          account_status,
          must_change_password
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8,'pending',$9)
        RETURNING *
          
      `,
      [
        organization_id,
        normalizedEmployeeCode,
        normalizedUsername,
        normalizedEmail,
        normalizedPhone,
        passwordHash,
        normalizedName,
        designation_id,
        must_change_password
      ]
    );

    const user = userResult.rows[0];

    console.log("User created:", user.id);

    // =====================================================
    // 10. ASSIGN BRANCHES
    // =====================================================

    for (const branch of normalizedBranches) {
      await client.query(
        `
          INSERT INTO hms.user_branches (
            user_id,
            branch_id,
            organization_id,
            is_primary
          )
          VALUES ($1, $2, $3, $4)
        `,
        [
          user.id,
          branch.branch_id,
          organization_id,
          branch.is_primary
        ]
      );
    }

    console.log("Branch assignments completed.");

    // =====================================================
    // 11. ASSIGN ROLE
    // =====================================================

    await client.query(
      `
        INSERT INTO hms.user_roles (
          user_id,
          role_id
        )
        VALUES ($1, $2)
      `,
      [user.id, role_id]
    );

    console.log("Role assigned:", role_id);

    // =====================================================
    // 12. ASSIGN DEPARTMENT
    // =====================================================

    await client.query(
      `
        INSERT INTO hms.user_departments (
          user_id,
          department_id,
          is_primary
        )
        VALUES ($1, $2, TRUE)
      `,
      [user.id, department_id]
    );

    console.log("Department assigned:", department_id);

    // =====================================================
    // 13. COMMIT TRANSACTION
    // =====================================================

    await client.query("COMMIT");

    console.log("Employee transaction committed.");

    // =====================================================
    // 14. SEND OTP
    // =====================================================

    let otpSent = false;

    try {
      otpSent = await CreateSendOTP(normalizedEmail);
    } catch (mailError) {
      console.error("OTP email error:", mailError);
    }

    // =====================================================
    // 15. RESPONSE
    // =====================================================

    return res.status(201).json({
      success: true,
      message: otpSent
        ? "Employee created successfully. Verification OTP sent."
        : "Employee created successfully, but OTP delivery failed. Please resend OTP.",

      data: {
        id: user.id,
        organization_id: user.organization_id,
        employee_code: user.employee_code,
        username: user.username,
        email: user.email,
        phone: user.phone,
        display_name: user.display_name,
        account_status: user.account_status,
        must_change_password: user.must_change_password,

        branches: normalizedBranches,

        department: {
          id: department_id,
          name: departmentResult.rows[0].name
        },

        role: {
          id: role_id,
          name: roleResult.rows[0].name
        },

        email_verification_required: true,
        otp_sent: otpSent
      }
    });

  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError);
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Duplicate user or branch assignment detected.",
        constraint: error.constraint
      });
    }

    if (error.code === "23503") {
      return res.status(400).json({
        success: false,
        message: "Invalid organization, branch, user, department or role reference.",
        constraint: error.constraint
      });
    }

    console.error("Create employee error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create employee.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined
    });

  } finally {
    client.release();
  }
});

router.put("/verifyuserRegister", async (req, res) => {
  const { otp, email } = req.body;

  if (!otp || !email) {
    return res.status(400).json({
      message: "OTP and email are required",
    });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    // 1. Retrieve OTP from Redis
    const storedOtp = await redis.get(`otp:${cleanEmail}`);

    if (!storedOtp) {
      return res.status(400).json({
        message: "OTP expired",
      });
    }

    // 2. Verify OTP
    if (storedOtp !== String(otp).trim()) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // 3. Find the HMS user
    const userResult = await pool.query(
      `SELECT id, email, account_status
       FROM hms.users
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [cleanEmail]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = userResult.rows[0];

    // 4. Prevent reactivating an intentionally inactive or locked account
    if (user.account_status === "inactive" || user.account_status === "locked") {
      return res.status(403).json({
        message: "This account is inactive or locked. Please contact your administrator.",
      });
    }

    // 5. Activate account after successful OTP verification
    const updateResult = await pool.query(
      `UPDATE hms.users
       SET account_status = 'active',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, account_status`,
      [user.id]
    );

    // 6. Delete OTP after successful verification
    await redis.del(`otp:${cleanEmail}`);

    return res.status(200).json({
      message: "Email verified successfully. Your account is now active.",
      data: {
        user_id: updateResult.rows[0].id,
        email: updateResult.rows[0].email,
        account_status: updateResult.rows[0].account_status,
        verified: true,
      },
    });
  } catch (error) {
    console.error("HMS user verification error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
});
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;


router.post("/userLogin", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    try {
        const cleanEmail = email.trim().toLowerCase();

        console.log("\n========== HMS USER LOGIN ==========");
        console.log("Email:", cleanEmail);

        // --------------------------------------------------
        // 1. Fetch user and related master data
        // --------------------------------------------------

        const result = await pool.query(
            `
            SELECT
                u.id AS user_id,
                u.organization_id,
                u.employee_code,
                u.username,
                u.email,
                u.phone,
                u.display_name,
                u.password_hash,
                u.account_status,
                u.must_change_password,
                u.failed_login_count,
                u.locked_until,
                u.designation_id,

                dg.name AS designation,

                COALESCE(
                    (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'id', r.id,
                                'role_code', r.role_code,
                                'name', r.name
                            )
                            ORDER BY r.name
                        )
                        FROM hms.user_roles ur
                        JOIN hms.roles r
                            ON r.id = ur.role_id
                        WHERE ur.user_id = u.id
                    ),
                    '[]'::jsonb
                ) AS roles,

                COALESCE(
                    (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'id', d.id,
                                'name', d.name,
                                'department_code', d.department_code,
                                'is_primary', ud.is_primary
                            )
                            ORDER BY ud.is_primary DESC, d.name
                        )
                        FROM hms.user_departments ud
                        JOIN hms.departments d
                            ON d.id = ud.department_id
                        WHERE ud.user_id = u.id
                    ),
                    '[]'::jsonb
                ) AS departments,

                (
                    SELECT jsonb_build_object(
                        'id', r.id,
                        'role_code', r.role_code,
                        'name', r.name
                    )
                    FROM hms.user_roles ur
                    JOIN hms.roles r
                        ON r.id = ur.role_id
                    WHERE ur.user_id = u.id
                    ORDER BY r.name
                    LIMIT 1
                ) AS primary_role,

                (
                    SELECT jsonb_build_object(
                        'id', d.id,
                        'name', d.name,
                        'department_code', d.department_code
                    )
                    FROM hms.user_departments ud
                    JOIN hms.departments d
                        ON d.id = ud.department_id
                    WHERE ud.user_id = u.id
                    ORDER BY ud.is_primary DESC, ud.assigned_at ASC
                    LIMIT 1
                ) AS primary_department

            FROM hms.users u

            LEFT JOIN hms.designations dg
                ON dg.id = u.designation_id
                AND dg.organization_id = u.organization_id

            WHERE LOWER(u.email) = $1

            LIMIT 2
            `,
            [cleanEmail]
        );

        console.log("Matching accounts:", result.rows.length);

        // --------------------------------------------------
        // 2. Check duplicate accounts
        // --------------------------------------------------

        if (result.rows.length > 1) {
            return res.status(400).json({
                message: "Multiple accounts use this email. Contact your administrator."
            });
        }

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        console.log("User ID:", user.user_id);
        console.log("Organization:", user.organization_id);

        // --------------------------------------------------
        // 3. Check temporary lock
        // --------------------------------------------------

        if (
            user.locked_until &&
            new Date(user.locked_until) > new Date()
        ) {
            return res.status(423).json({
                message: "Account temporarily locked due to failed login attempts. Try again later.",
                locked_until: user.locked_until
            });
        }

        // --------------------------------------------------
        // 4. Verify password
        // --------------------------------------------------

        const correctPassword = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!correctPassword) {

            const attempts = Number(user.failed_login_count || 0) + 1;
            const shouldLock = attempts >= MAX_FAILED_LOGINS;

            await pool.query(
                `
                UPDATE hms.users
                SET
                    failed_login_count = $2,
                    locked_until = CASE
                        WHEN $3 THEN now() + ($4 || ' minutes')::interval
                        ELSE locked_until
                    END,
                    updated_at = now()
                WHERE id = $1
                `,
                [
                    user.user_id,
                    shouldLock ? 0 : attempts,
                    shouldLock,
                    String(LOCK_MINUTES)
                ]
            );

            console.log("Incorrect password. Attempts:", attempts);

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // --------------------------------------------------
        // 5. Check account status
        // --------------------------------------------------

        if (user.account_status === "pending") {
            return res.status(401).json({
                message: "Email verification required. Contact the HR department."
            });
        }

        if (user.account_status === "locked") {
            return res.status(403).json({
                message: "Your account is locked. Contact your administrator."
            });
        }

        if (user.account_status !== "active") {
            return res.status(403).json({
                message: "Your account is deactivated."
            });
        }

        // --------------------------------------------------
        // 6. Extract roles and departments
        // --------------------------------------------------

        const roles = user.roles || [];
        const departments = user.departments || [];

        const primaryRole = user.primary_role || null;
        const primaryDepartment = user.primary_department || null;

        console.log("Roles:", roles);
        console.log("Departments:", departments);
        console.log("Designation:", user.designation);

        // --------------------------------------------------
        // 7. Reset failed attempts and record login
        // --------------------------------------------------

        await pool.query(
            `
            UPDATE hms.users
            SET
                failed_login_count = 0,
                locked_until = NULL,
                last_login_at = now(),
                updated_at = now()
            WHERE id = $1
            `,
            [user.user_id]
        );

        // --------------------------------------------------
        // 8. Create JWT
        // --------------------------------------------------

        const token = await createJwt({
            id: user.user_id,
            user_id: user.user_id,

            organization_id: user.organization_id,

            employee_code: user.employee_code,
            username: user.username,
            Name: user.display_name,

            // Backward compatibility
            Role: primaryRole?.name || null,
            role_id: primaryRole?.id || null,

            // New multiple-role support
            roles: roles,

            email: user.email,
            mobile: user.phone,

            department_id: primaryDepartment?.id || null,
            departments: departments,

            designation_id: user.designation_id,
            designation: user.designation,

            userType: "client"
        });

        if (!token) {
            return res.status(500).json({
                message: "JWT creation error"
            });
        }

        // --------------------------------------------------
        // 9. Login successful
        // --------------------------------------------------

        console.log("Login successful:", user.user_id);
        console.log("====================================\n");

        return res.status(200).json({
            message: "Login successful",

            Logintoken: token,

            data: {
                user_id: user.user_id,
                organization_id: user.organization_id,

                employee_code: user.employee_code,
                username: user.username,
                display_name: user.display_name,

                email: user.email,
                phone: user.phone,

                role: primaryRole?.name || null,
                role_id: primaryRole?.id || null,
                roles: roles,

                designation_id: user.designation_id,
                designation: user.designation,

                department: primaryDepartment?.name || null,
                department_id: primaryDepartment?.id || null,
                departments: departments,

                must_change_password: user.must_change_password,
                account_status: user.account_status
            }
        });

    } catch (error) {

        console.error("Error at /userLogin:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

router.post("/resendEmployeeOTP", async (req, res) => {
    try {
        const { employee_id } = req.body;

        if (!employee_id) {
            return res.status(400).json({
                message: "Employee ID is required"
            });
        }

        // Get employee
        const result = await pool.query(
            `
            SELECT
                id,
                email,
                verified,
                status
            FROM employees
            WHERE id = $1
            LIMIT 1
            `,
            [employee_id]
        );

        const employee = result.rows[0];

        if (!employee) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        // Check employee status
        if (!employee.status) {
            return res.status(403).json({
                message: "Employee account is inactive"
            });
        }

        // Already verified
        if (employee.verified) {
            return res.status(400).json({
                message: "Employee is already verified"
            });
        }

        // Generate and send OTP
        const mailSend = await CreateSendOTP(employee.email);

        if (!mailSend) {
            return res.status(500).json({
                message: "Failed to send OTP email"
            });
        }

        return res.status(200).json({
            message: "Verification OTP sent successfully"
        });

    } catch (error) {

        console.error("Resend employee OTP error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});
router.get("/employees", async (req, res) => {
  const {
    employee_code,
    username,
    name,
    email,
    phone,
    organization_id,
    department_id,
    role_id,
    status,
    account_status,
    must_change_password,
  } = req.query;

  try {
    let query = `
      SELECT
        u.id,
        u.organization_id,
        u.employee_code,
        u.username,
        u.email,
        u.phone,
        u.display_name,
        u.account_status,
        u.must_change_password,
        u.last_login_at,
        u.failed_login_count,
        u.locked_until,
        u.created_at,
        u.updated_at,

        org.organization_data,

        COALESCE(dept.departments, '[]'::jsonb) AS departments,
        COALESCE(rol.roles, '[]'::jsonb) AS roles

      FROM hms.users u

      LEFT JOIN hms.organizations org
        ON org.id = u.organization_id

      LEFT JOIN LATERAL (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', d.id,
            'details', to_jsonb(d)
          )
        ) AS departments
        FROM hms.user_departments ud
        INNER JOIN hms.departments d
          ON d.id = ud.department_id
        WHERE ud.user_id = u.id
      ) dept ON TRUE

      LEFT JOIN LATERAL (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'details', to_jsonb(r)
          )
        ) AS roles
        FROM hms.user_roles ur
        INNER JOIN hms.roles r
          ON r.id = ur.role_id
        WHERE ur.user_id = u.id
      ) rol ON TRUE

      WHERE 1 = 1
    `;

    const values = [];
    let index = 1;

    if (employee_code) {
      query += ` AND u.employee_code ILIKE $${index}`;
      values.push(`%${employee_code}%`);
      index++;
    }

    if (username) {
      query += ` AND u.username ILIKE $${index}`;
      values.push(`%${username}%`);
      index++;
    }

    if (name) {
      query += ` AND u.display_name ILIKE $${index}`;
      values.push(`%${name}%`);
      index++;
    }

    if (email) {
      query += ` AND u.email ILIKE $${index}`;
      values.push(`%${email}%`);
      index++;
    }

    if (phone) {
      query += ` AND u.phone ILIKE $${index}`;
      values.push(`%${phone}%`);
      index++;
    }

    if (organization_id) {
      query += ` AND u.organization_id = $${index}`;
      values.push(organization_id);
      index++;
    }

    const requestedStatus = account_status ?? status;

    if (requestedStatus !== undefined) {
      const allowedStatuses = ["active", "inactive", "locked", "pending"];

      if (!allowedStatuses.includes(requestedStatus)) {
        return res.status(400).json({
          message:
            "Invalid account status. Use active, inactive, locked, or pending.",
        });
      }

      query += ` AND u.account_status = $${index}`;
      values.push(requestedStatus);
      index++;
    }

    if (must_change_password !== undefined) {
      if (!["true", "false"].includes(must_change_password)) {
        return res.status(400).json({
          message: "must_change_password must be true or false.",
        });
      }

      query += ` AND u.must_change_password = $${index}`;
      values.push(must_change_password === "true");
      index++;
    }

    if (department_id) {
      query += `
        AND EXISTS (
          SELECT 1
          FROM hms.user_departments ud_filter
          WHERE ud_filter.user_id = u.id
            AND ud_filter.department_id = $${index}
        )
      `;
      values.push(department_id);
      index++;
    }

    if (role_id) {
      query += `
        AND EXISTS (
          SELECT 1
          FROM hms.user_roles ur_filter
          WHERE ur_filter.user_id = u.id
            AND ur_filter.role_id = $${index}
        )
      `;
      values.push(role_id);
      index++;
    }

    query += ` ORDER BY u.created_at DESC`;

    const result = await pool.query(query.replace(
      "org.organization_data",
      "to_jsonb(org) AS organization_data"
    ), values);

    return res.status(200).json({
      message: "Employees retrieved successfully.",
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get HMS employees error:", error);

    return res.status(500).json({
      message: "Failed to retrieve employees.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});
module.exports=router
// router.put(
//     "/employees/:employee_id/deactivate",
//    
//     async (req, res) => {

//         const { employee_id } = req.params;

//         if (!employee_id) {
//             return res.status(400).json({
//                 message: "Employee ID is required"
//             });
//         }

//         try {

//             const result = await pool.query(
//                 `
//                 UPDATE employees
//                 SET
//                     status = FALSE,
//                     updated_at = NOW()
//                 WHERE id = $1
//                   AND status = TRUE
//                 RETURNING
//                     id,
//                     employee_code,
//                     email,
//                     status
//                 `,
//                 [employee_id]
//             );

//             if (result.rows.length === 0) {
//                 return res.status(404).json({
//                     message: "Employee not found or already inactive"
//                 });
//             }

//             // Also disable login account
//             await pool.query(
//                 `
//                 UPDATE users
//                 SET
//                     status = FALSE,
//                     updated_at = NOW()
//                 WHERE employee_id = $1
//                 `,
//                 [employee_id]
//             );

//             return res.status(200).json({
//                 message: "Employee deactivated successfully",
//                 data: result.rows[0]
//             });

//         } catch (error) {

//             console.error(
//                 "Deactivate employee error:",
//                 error
//             );

//             return res.status(500).json({
//                 message: "Internal server error"
//             });
//         }
//     }
// );
// router.put("/employees/:employee_id", async (req, res) => {

//     const { employee_id } = req.params;

//     const {
//         employee_code,
//         first_name,
//         middle_name,
//         last_name,
//         gender,
//         date_of_birth,
        
//         mobile,
//         department_id,
//         designation_id,
//         role_id,
//         shift_id,
//         employment_type,
//         joining_date,
//         salary
//     } = req.body;

//     if (!employee_id) {
//         return res.status(400).json({
//             message: "Employee ID is required"
//         });
//     }

//     try {

//         // Check employee
//         const existing = await pool.query(
//             `
//             SELECT id
//             FROM employees
//             WHERE id = $1
//             LIMIT 1
//             `,
//             [employee_id]
//         );

//         if (existing.rows.length === 0) {
//             return res.status(404).json({
//                 message: "Employee not found"
//             });
//         }

//         const result = await pool.query(
//             `
//             UPDATE employees
//             SET
//                 employee_code = COALESCE($1, employee_code),
//                 first_name = COALESCE($2, first_name),
//                 middle_name = COALESCE($3, middle_name),
//                 last_name = COALESCE($4, last_name),
//                 gender = COALESCE($5, gender),
//                 date_of_birth = COALESCE($6, date_of_birth),
               
//                 mobile = COALESCE($7, mobile),
//                 department_id = COALESCE($8, department_id),
//                 designation_id = COALESCE($9, designation_id),
//                 role_id = COALESCE($10, role_id),
//                 shift_id = COALESCE($11, shift_id),
//                 employment_type = COALESCE($12, employment_type),
//                 joining_date = COALESCE($13, joining_date),
//                 salary = COALESCE($14, salary),
//                 updated_at = NOW()

//             WHERE id = $15

//             RETURNING
//                 id,
//                 employee_code,
//                 first_name,
//                 middle_name,
//                 last_name,
             
//                 mobile,
//                 department_id,
//                 designation_id,
//                 role_id,
//                 shift_id,
//                 employment_type,
//                 joining_date,
//                 salary,
//                 status,
//                 embedding_got,
//                 verified,
//                 profile_completed,
//                 updated_at
//             `,
//             [
//                 employee_code?.trim(),
//                 first_name?.trim(),
//                 middle_name?.trim(),
//                 last_name?.trim(),
//                 gender?.trim(),
//                 date_of_birth,
              
//                 mobile?.trim(),
//                 department_id,
//                 designation_id,
//                 role_id,
//                 shift_id,
//                 employment_type?.trim(),
//                 joining_date,
//                 salary,
//                 employee_id
//             ]
//         );

//         return res.status(200).json({
//             message: "Employee updated successfully",
//             data: result.rows[0]
//         });

//     } catch (error) {

//         if (error.code === "23505") {
//             return res.status(400).json({
//                 message: "Employee code already exists"
//             });
//         }

//         console.error("Update employee error:", error);

//         return res.status(500).json({
//             message: "Internal server error"
//         });
//     }
// });

// router.put("/forgotPassword", async (req, res) => {
//     try {

//         const {
//             email,
//             newPassword
//         } = req.body;

//         // ============================================================
//         // VALIDATION
//         // ============================================================

//         if (!email || !newPassword) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "email and new password fields are required"
//             });
//         }

//         // ============================================================
//         // FIND USER
//         // ============================================================

//         const userResult = await pool.query(
//             `
//             SELECT
//                 id,
//                 employee_id,
//                 email
//             FROM users
//             WHERE email = $1
//             LIMIT 1
//             `,
//             [email.trim().toLowerCase()]
//         );

//         const user = userResult.rows[0];

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found"
//             });
//         }

//         // ============================================================
//         // HASH NEW PASSWORD
//         // ============================================================

//         const hashedPassword =
//             await bcrypt.hash(
//                 newPassword,
//                 10
//             );

//         // ============================================================
//         // UPDATE PASSWORD
//         // ============================================================

//         await pool.query(
//             `
//             UPDATE users
//             SET
//                 password_hash = $1,
//                 updated_at = NOW()
//             WHERE id = $2
//             `,
//             [
//                 hashedPassword,
//                 user.id
//             ]
//         );

//         // ============================================================
//         // RESPONSE
//         // ============================================================

//         return res.status(200).json({

//             success: true,

//             message:
//                 "Password updated successfully"
//         });

//     } catch (error) {

//         console.error(
//             "forgotPassword error:",
//             error
//         );

//         return res.status(500).json({

//             success: false,

//             message:
//                 "Server error",

//             error:
//                 error.message
//         });
//     }
// });
// router.put("/expoToken", async (req, res) => {
//     try {

//         const {
//             userId,
//             expoToken
//         } = req.body;

//         // ============================================================
//         // VALIDATION
//         // ============================================================

//         if (!userId || !expoToken) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "userId and expoToken are required"
//             });
//         }

//         // ============================================================
//         // UPDATE EXPO TOKEN
//         // ============================================================

//         const result = await pool.query(
//             `
//             UPDATE users
//             SET
//                 expo_token = $1,
//                 updated_at = NOW()
//             WHERE id = $2

//             RETURNING
//                 id,
//                 employee_id,
//                 email,
//                 expo_token
//             `,
//             [
//                 expoToken.trim(),
//                 userId
//             ]
//         );

//         // ============================================================
//         // USER NOT FOUND
//         // ============================================================

//         if (result.rows.length === 0) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found"
//             });
//         }

//         // ============================================================
//         // RESPONSE
//         // ============================================================

//         return res.status(200).json({

//             success: true,

//             message:
//                 "Expo token updated successfully",

//             user: result.rows[0]
//         });

//     } catch (error) {

//         console.error(
//             "expoToken error:",
//             error
//         );

//         return res.status(500).json({

//             success: false,

//             message:
//                 "Server error",

//             error:
//                 error.message
//         });
//     }
// });
module.exports=router