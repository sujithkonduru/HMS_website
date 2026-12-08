const express=require("express")
const router=express.Router()
const crypto = require("crypto");
const {pool}=require("../../DB/psql")
router.get("/patient/search", async (req, res) => {
    const traceId = `PATIENT-SEARCH-${Date.now()}`;

    console.log("\n======================================");
    console.log("PATIENT MOBILE SEARCH");
    console.log("TRACE ID:", traceId);

    try {
        const { phone,organizationId } = req.body;

        // Organization must come from authenticated user/JWT
        

        console.log("Organization:", organizationId);
        console.log("Phone:", phone);

        // ---------------------------------------------
        // 1. Validate input
        // ---------------------------------------------

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required"
            });
        }

        if (!phone) {
            return res.status(400).json({
                success: false,
                message: "Mobile number is required"
            });
        }

        const cleanPhone = String(phone).replace(/\D/g, "");

        if (cleanPhone.length < 10 || cleanPhone.length > 15) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid mobile number"
            });
        }

        console.log("Normalized phone:", cleanPhone);

        // ---------------------------------------------
        // 2. Search patient within organization
        // ---------------------------------------------

        const result = await pool.query(
            `
            SELECT p.*
            FROM hms.patients p
            WHERE p.organization_id = $1
              AND regexp_replace(
                    COALESCE(p.phone, ''),
                    '[^0-9]',
                    '',
                    'g'
                  ) = $2
            ORDER BY p.created_at DESC
            LIMIT 10
            `,
            [organizationId, cleanPhone]
        );

        console.log("Matching patients:", result.rows.length);

        // ---------------------------------------------
        // 3. No existing patient
        // ---------------------------------------------

        if (result.rows.length === 0) {
            console.log("NEW PATIENT");

            return res.status(200).json({
                success: true,
                status: "NEW_PATIENT",
                patient: null,
                message: "No previous patient record found. Register as a new patient."
            });
        }

        // ---------------------------------------------
        // 4. Existing patient
        // ---------------------------------------------

        if (result.rows.length > 1) {
            console.log("Multiple matching patient records");

            return res.status(200).json({
                success: true,
                status: "MULTIPLE_MATCHES",
                patients: result.rows,
                count: result.rows.length,
                message: "Multiple patient records found. Please select the correct patient."
            });
        }

        const patient = result.rows[0];

        console.log("Existing patient found:", patient.id);

        return res.status(200).json({
            success: true,
            status: "EXISTING_PATIENT",
            patient,
            message: "Existing patient record found"
        });

    } catch (error) {
        console.error("Patient search error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to search patient details",
            trace_id: traceId
        });
    }
});
function normalizeDateOfBirth(value) {
    if (!value) return null;

    const input = String(value).trim();

    let year, month, day;

    // YYYY-MM-DD
    let match = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (match) {
        [, year, month, day] = match;
    }

    // DD-MM-YYYY or DD/MM/YYYY
    if (!match) {
        match = input.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);

        if (match) {
            [, day, month, year] = match;
        }
    }

    if (!match) {
        throw new Error(
            "Invalid date of birth. Use YYYY-MM-DD or DD-MM-YYYY."
        );
    }

    year = Number(year);
    month = Number(month);
    day = Number(day);

    const dob = new Date(Date.UTC(year, month - 1, day));

    // Reject invalid dates such as 31 February
    if (
        dob.getUTCFullYear() !== year ||
        dob.getUTCMonth() !== month - 1 ||
        dob.getUTCDate() !== day
    ) {
        throw new Error("Invalid date of birth");
    }

    const today = new Date();
    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    if (dob.getTime() > todayUTC) {
        throw new Error("Date of birth cannot be in the future");
    }

    return [
        year,
        String(month).padStart(2, "0"),
        String(day).padStart(2, "0")
    ].join("-");
}
router.post("/patient/add", async (req, res) => {

    const traceId = `PATIENT-ADD-${Date.now()}`;
    let client;

    try {

        // ==========================================
        // 1. REQUEST BODY
        // ==========================================

        const {
            first_name,
            middle_name,
            last_name,
            phone,

            date_of_birth,
            birth_date_is_estimated,

            sex_at_birth,
            gender_identity,
            blood_group,
            preferred_language,

            address,
            identity_document_type,
            identity_document_last4,

            temperature_c,
            weight_kg,
            height_cm,

            chief_complaint,
            symptom_duration,
            clinical_notes,

            // Keeping body-based authentication for testing
            organizationId: organizationIdRaw,
            receptionistId: receptionistIdRaw,

            attending_doctor_id,

            // NEW: Custom encounter data
            data

        } = req.body;

        const organizationId = String(
            organizationIdRaw || ""
        ).trim();

        const receptionistId = String(
            receptionistIdRaw || ""
        ).trim();

        const attendingDoctorId = String(
            attending_doctor_id || ""
        ).trim();

        console.log("\n========================================");
        console.log("PATIENT REGISTRATION");
        console.log("TRACE:", traceId);

        console.log(
            "Organization:",
            JSON.stringify(organizationId)
        );

        console.log(
            "Receptionist:",
            JSON.stringify(receptionistId)
        );

        // ==========================================
        // 2. REQUIRED FIELDS
        // ==========================================

        if (!organizationId || !receptionistId) {
            return res.status(400).json({
                success: false,
                message: "Organization ID and receptionist ID are required"
            });
        }

        if (!first_name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "First name is required"
            });
        }

        if (!phone) {
            return res.status(400).json({
                success: false,
                message: "Mobile number is required"
            });
        }

        if (!chief_complaint?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Patient symptoms are required"
            });
        }

        if (!attendingDoctorId) {
            return res.status(400).json({
                success: false,
                message: "Please select a doctor"
            });
        }

        // ==========================================
        // 3. VALIDATE CUSTOM ENCOUNTER DATA
        // ==========================================

        if (
            data !== undefined &&
            (
                data === null ||
                typeof data !== "object" ||
                Array.isArray(data)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Encounter data must be a valid JSON object"
            });
        }

        // Defaults can be overridden for supported custom fields,
        // except source, which is controlled by this registration route.
        const encounterData = {
            ...(data || {}),

            case_type: data?.case_type || "general",

            triage_category:
                data?.triage_category || "normal",

            source: "reception"
        };

        // ==========================================
        // 4. NORMALIZE MOBILE NUMBER
        // ==========================================

        let cleanPhone = String(phone).replace(/\D/g, "");

        if (
            cleanPhone.length === 12 &&
            cleanPhone.startsWith("91")
        ) {
            cleanPhone = cleanPhone.substring(2);
        }

        if (cleanPhone.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit Indian mobile number"
            });
        }

        console.log("Normalized phone:", cleanPhone);

        // ==========================================
        // 5. VALIDATE VITALS
        // ==========================================

        function validateVital(value, name, min, max) {

            if (
                value === undefined ||
                value === null ||
                value === ""
            ) {
                return null;
            }

            const number = Number(value);

            if (
                !Number.isFinite(number) ||
                number < min ||
                number > max
            ) {
                throw new Error(
                    `${name} must be between ${min} and ${max}`
                );
            }

            return number;
        }

        const temperature = validateVital(
            temperature_c,
            "Temperature",
            25,
            45
        );

        const weight = validateVital(
            weight_kg,
            "Weight",
            0.1,
            500
        );

        const height = validateVital(
            height_cm,
            "Height",
            20,
            300
        );

        let bmi = null;

        if (weight !== null && height !== null) {

            const heightMeters = height / 100;

            bmi = Number(
                (
                    weight /
                    (heightMeters * heightMeters)
                ).toFixed(2)
            );
        }

        // ==========================================
        // 6. VALIDATE DATE OF BIRTH
        // ==========================================

        let normalizedDOB = null;

        if (date_of_birth) {

            try {
                normalizedDOB = normalizeDateOfBirth(
                    date_of_birth
                );

            } catch (error) {

                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }
        }

        // ==========================================
        // 7. VALIDATE ADDRESS
        // ==========================================

        if (
            address !== undefined &&
            (
                address === null ||
                typeof address !== "object" ||
                Array.isArray(address)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Address must be a valid JSON object"
            });
        }

        // ==========================================
        // 8. CONNECT DATABASE
        // ==========================================

        client = await pool.connect();

        await client.query("BEGIN");

        console.log("Transaction started");

        // Prevent simultaneous registrations for same number

        await client.query(
            `
            SELECT pg_advisory_xact_lock(
                hashtextextended($1, 0)
            )
            `,
            [`${organizationId}:${cleanPhone}`]
        );

        // ==========================================
        // 9. VERIFY ORGANIZATION
        // ==========================================

        const organization = await client.query(
            `
            SELECT id
            FROM hms.organizations
            WHERE id = $1
              AND is_active = TRUE
            `,
            [organizationId]
        );

        if (!organization.rows.length) {

            await client.query("ROLLBACK");

            return res.status(403).json({
                success: false,
                message: "Organization is inactive or invalid"
            });
        }

        // ==========================================
        // 10. VERIFY SELECTED DOCTOR
        // ==========================================

        const doctorResult = await client.query(
            `
            SELECT
                u.id,
                u.employee_code,
                u.display_name

            FROM hms.users u

            WHERE u.id = $1
              AND u.organization_id = $2
              AND u.account_status = 'active'

              AND EXISTS (
                  SELECT 1
                  FROM hms.user_roles ur

                  JOIN hms.roles r
                    ON r.id = ur.role_id

                  WHERE ur.user_id = u.id
                    AND r.role_code = 'DOCTOR'

                    AND (
                        r.organization_id = u.organization_id
                        OR r.organization_id IS NULL
                    )
              )

            LIMIT 1
            `,
            [
                attendingDoctorId,
                organizationId
            ]
        );

        if (!doctorResult.rows.length) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Selected doctor is invalid or inactive"
            });
        }

        const doctor = doctorResult.rows[0];

        console.log(
            "Selected doctor:",
            doctor.display_name
        );

        // ==========================================
        // 11. FIND EXISTING PATIENT
        // ==========================================

        const patientSearch = await client.query(
            `
            SELECT p.*

            FROM hms.patients p

            WHERE p.organization_id = $1

              AND regexp_replace(
                    COALESCE(p.phone, ''),
                    '[^0-9]',
                    '',
                    'g'
                  ) IN ($2, '91' || $2)

              AND p.merged_into_patient_id IS NULL

            LIMIT 1
            `,
            [
                organizationId,
                cleanPhone
            ]
        );

        let patient;
        let patientCreated = false;

        // ==========================================
        // 12. EXISTING PATIENT: SIX-HOUR RULE
        // ==========================================

        if (patientSearch.rows.length > 0) {

            patient = patientSearch.rows[0];

            console.log(
                "Existing patient found:",
                patient.id
            );

            const recentEncounter = await client.query(
                `
                SELECT
                    id,
                    encounter_number,
                    started_at,
                    status,
                    attending_doctor_id,
                    chief_complaint

                FROM hms.encounters

                WHERE organization_id = $1
                  AND patient_id = $2
                  AND started_at >= NOW() - INTERVAL '6 hours'

                ORDER BY started_at DESC

                LIMIT 1
                `,
                [
                    organizationId,
                    patient.id
                ]
            );

            if (recentEncounter.rows.length > 0) {

                const existingEncounter =
                    recentEncounter.rows[0];

                await client.query("ROLLBACK");

                console.log(
                    "Registration blocked: encounter within six hours"
                );

                return res.status(409).json({
                    success: false,

                    status: "RECENT_ENCOUNTER_EXISTS",

                    message:
                        "This patient already has a visit registered within the last 6 hours.",

                    patient: {
                        id: patient.id,
                        patient_number: patient.patient_number,
                        first_name: patient.first_name,
                        last_name: patient.last_name,
                        phone: patient.phone
                    },

                    existing_encounter: existingEncounter
                });
            }

            console.log(
                "Last encounter is older than six hours. Creating new encounter."
            );

        } else {

            // ==========================================
            // 13. NEW PATIENT
            // ==========================================

            console.log(
                "New patient. Creating patient profile."
            );

            const patientNumber =
                `PAT-${crypto.randomUUID()
                    .replace(/-/g, "")
                    .substring(0, 12)
                    .toUpperCase()}`;

            const patientResult = await client.query(
                `
                INSERT INTO hms.patients (
                    organization_id,
                    patient_number,
                    first_name,
                    middle_name,
                    last_name,
                    phone,
                    date_of_birth,
                    birth_date_is_estimated,
                    sex_at_birth,
                    gender_identity,
                    blood_group,
                    preferred_language,
                    address,
                    identity_document_type,
                    identity_document_last4,
                    registration_status,
                    created_by,
                    created_at,
                    updated_at
                )

                VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8,
                    $9, $10, $11, $12, $13::jsonb,
                    $14, $15, 'active', $16, NOW(), NOW()
                )

                RETURNING *
                `,
                [
                    organizationId,
                    patientNumber,
                    first_name.trim(),
                    middle_name?.trim() || null,
                    last_name?.trim() || null,
                    cleanPhone,
                    normalizedDOB,
                    birth_date_is_estimated === true ||
                        birth_date_is_estimated === "true",
                    sex_at_birth || null,
                    gender_identity || null,
                    blood_group || null,
                    preferred_language || null,
                    JSON.stringify(address || {}),
                    identity_document_type || null,
                    identity_document_last4 || null,
                    receptionistId
                ]
            );

            patient = patientResult.rows[0];

            patientCreated = true;

            console.log(
                "New patient created:",
                patient.id
            );
        }

        // ==========================================
        // 14. CREATE NEW ENCOUNTER
        // ==========================================

        const encounterNumber =
            `ENC-${crypto.randomUUID()
                .replace(/-/g, "")
                .substring(0, 12)
                .toUpperCase()}`;

        const encounterResult = await client.query(
            `
            INSERT INTO hms.encounters (
                organization_id,
                encounter_number,
                patient_id,
                encounter_type,
                status,
                started_at,
                attending_doctor_id,
                created_by,
                temperature_c,
                weight_kg,
                height_cm,
                bmi,
                chief_complaint,
                symptom_duration,
                clinical_notes,
                data,
                created_at,
                updated_at
            )

            VALUES (
                $1, $2, $3, 'outpatient', 'open', NOW(),
                $4, $5, $6, $7, $8, $9, $10, $11,
                $12, $13::jsonb, NOW(), NOW()
            )

            RETURNING *
            `,
            [
                organizationId,
                encounterNumber,
                patient.id,
                doctor.id,
                receptionistId,
                temperature,
                weight,
                height,
                bmi,
                chief_complaint.trim(),
                symptom_duration || null,
                clinical_notes || null,
                JSON.stringify(encounterData)
            ]
        );

        const encounter = encounterResult.rows[0];

        console.log(
            "Encounter created:",
            encounter.id
        );

        // ==========================================
        // 15. COMMIT TRANSACTION
        // ==========================================

        await client.query("COMMIT");

        console.log("Registration completed successfully");
        console.log("Patient:", patient.patient_number);
        console.log("Encounter:", encounter.encounter_number);
        console.log("Doctor:", doctor.display_name);
        console.log("Patient newly created:", patientCreated);
        console.log("Custom data:", encounter.data);

        console.log("========================================\n");

        return res.status(patientCreated ? 201 : 200).json({

            success: true,

            status: patientCreated
                ? "PATIENT_CREATED"
                : "EXISTING_PATIENT_NEW_ENCOUNTER",

            message: patientCreated
                ? "Patient and encounter registered successfully"
                : "Existing patient registered for a new encounter successfully",

            patient_created: patientCreated,

            patient: {
                id: patient.id,
                patient_number: patient.patient_number,
                first_name: patient.first_name,
                middle_name: patient.middle_name,
                last_name: patient.last_name,
                phone: patient.phone,
                date_of_birth: patient.date_of_birth,
                sex_at_birth: patient.sex_at_birth,
                blood_group: patient.blood_group
            },

            encounter: {
                id: encounter.id,
                encounter_number: encounter.encounter_number,
                encounter_type: encounter.encounter_type,
                status: encounter.status,
                started_at: encounter.started_at,
                attending_doctor_id: encounter.attending_doctor_id,

                temperature_c: encounter.temperature_c,
                weight_kg: encounter.weight_kg,
                height_cm: encounter.height_cm,
                bmi: encounter.bmi,

                chief_complaint: encounter.chief_complaint,
                symptom_duration: encounter.symptom_duration,
                clinical_notes: encounter.clinical_notes,

                custom_data: encounter.data
            },

            doctor: {
                id: doctor.id,
                employee_code: doctor.employee_code,
                name: doctor.display_name
            },

            trace_id: traceId
        });

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("PATIENT REGISTRATION ERROR:", {
            traceId,
            message: error.message,
            code: error.code,
            constraint: error.constraint,
            detail: error.detail
        });

        if (
            error.code === "23505" &&
            error.constraint === "uq_patients_org_phone"
        ) {
            return res.status(409).json({
                success: false,
                status: "EXISTING_PATIENT",
                message: "This mobile number is already registered."
            });
        }

        if (
            error.message?.includes("Temperature") ||
            error.message?.includes("Weight") ||
            error.message?.includes("Height")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to register patient",
            trace_id: traceId
        });

    } finally {

        if (client) {
            client.release();
        }
    }
});

module.exports=router