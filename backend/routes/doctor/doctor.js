const express=require("express")
const router=express.Router()
const {pool,Ipool}=require("../../DB/psql")
router.get("/queue/today", async (req, res) => {
    const traceId = `DOCTOR-QUEUE-${Date.now()}`;
const {organizationId,doctorId}=req.body
    try {
        // 1. Get authenticated doctor details
        // const organizationId = String(
        //     req.user?.organization_id || ""
        // ).trim();

        // const doctorId = String(
        //     req.user?.user_id || req.user?.id || ""
        // ).trim();

        if (!organizationId || !doctorId) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication details"
            });
        }

        // 2. Optional filters
        const status = req.query.status
            ? String(req.query.status).trim()
            : null;

        let customData = null;

        if (req.query.data) {
            try {
                customData = JSON.parse(req.query.data);

                if (
                    !customData ||
                    typeof customData !== "object" ||
                    Array.isArray(customData)
                ) {
                    throw new Error("Data filter must be a JSON object");
                }
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid custom data filter JSON"
                });
            }
        }

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 50, 1),
            100
        );

        // 3. Fetch today's encounters in organization timezone
        const result = await pool.query(
            `
            WITH organization_settings AS (
                SELECT
                    COALESCE(timezone, 'Asia/Kolkata') AS tz
                FROM hms.organizations
                WHERE id = $1
            ),
            today_bounds AS (
                SELECT
                    (
                        date_trunc(
                            'day',
                            NOW() AT TIME ZONE tz
                        ) AT TIME ZONE tz
                    ) AS start_time,

                    (
                        (
                            date_trunc(
                                'day',
                                NOW() AT TIME ZONE tz
                            ) + INTERVAL '1 day'
                        ) AT TIME ZONE tz
                    ) AS end_time
                FROM organization_settings
            )

            SELECT
                e.id AS encounter_id,
                e.encounter_number,
                e.encounter_type,
                e.status,
                e.started_at,
                e.department_id,
                e.attending_doctor_id,

                e.temperature_c,
                e.weight_kg,
                e.height_cm,
                e.bmi,

                e.chief_complaint,
                e.symptom_duration,
                e.clinical_notes,

                e.data AS custom_data,

                p.id AS patient_id,
                p.patient_number,
                p.first_name,
                p.middle_name,
                p.last_name,
                p.phone,
                p.date_of_birth,
                p.sex_at_birth,
                p.blood_group,
                p.preferred_language

            FROM hms.encounters e

            JOIN hms.patients p
                ON p.id = e.patient_id
               AND p.organization_id = e.organization_id

            CROSS JOIN today_bounds b

            WHERE
                e.organization_id = $1
                AND e.attending_doctor_id = $2

                AND e.started_at >= b.start_time
                AND e.started_at < b.end_time

                AND ($3::varchar IS NULL OR e.status = $3)

                AND (
                    $4::jsonb IS NULL
                    OR e.data @> $4::jsonb
                )

            ORDER BY
                e.started_at ASC

            LIMIT $5
            `,
            [
                organizationId,
                doctorId,
                status,
                customData ? JSON.stringify(customData) : null,
                limit
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Today's assigned patients fetched successfully",
            traceId,
            count: result.rows.length,
            filters: {
                status,
                data: customData,
                limit
            },
            patients: result.rows
        });

    } catch (error) {
        console.error("DOCTOR QUEUE ERROR:", {
            traceId,
            message: error.message,
            code: error.code
        });

        return res.status(500).json({
            success: false,
            message: "Failed to fetch doctor's queue",
            traceId
        });
    }
});
//retrive previous recors of patient from router.get("/patient/search", async (req, res)

module.exports=router