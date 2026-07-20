import express from 'express';
import { supabase } from '../config/supabaseClient.js';
import { requireAuth, clerkClient, clerkMiddleware } from '@clerk/express';

const router = express.Router();

// GET ALL PLANS
router.get("/", async (req, res) => {
    const {data, error} = await supabase
        .rpc('execute_sql', {
            query_text: "SELECT * FROM plans ORDER BY created_at ASC"
        })
    if (error) {
        return res.status(400).json({error:error.message});
    }
    res.json(data);
});

// FIND PLAN BY ID
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    const { data, error } = await supabase
        .rpc('execute_sql', {
            query_text: `SELECT * FROM plans WHERE id = '${id}' LIMIT 1`
        });
    if (error) {
        return res.status(400).json({ error: error.message });
    }
    if (!data || data.length === 0) {
        return res.status(404).json({ message: 'Plan not found.' });
    }
    res.json(data[0]);
});

// CREATE NEW PLAN
router.post("/create", clerkMiddleware(), async (req, res) => {
    try {
        const { title, description, image, exerciseIds, author, email, difficulty } = req.body;
        
        // Use the getAuth helper instead of req.auth directly
        const userId = req.auth.userId;
        console.log(userId);
        console.log(req.auth);

        // Guard clause: If the user isn't logged in, stop immediately
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized: Missing authentication token" });
        }

        const safeString = (str) => str ? String(str).replace(/'/g, "''") : '';

        // Fetch user from Clerk
        const user = await clerkClient.users.getUser(userId);
        const userEmail = user.emailAddresses[0]?.emailAddress || '';
        const planAuthor = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Guest';

        const parsedExercises = Array.isArray(exerciseIds) ? JSON.stringify(exerciseIds) : safeString(exerciseIds);

        const query = `
            INSERT INTO plans ("title", "description", "image", "exercise_ids", "author", "email", "difficulty")
            VALUES ('${safeString(title)}', '${safeString(description)}', '${safeString(image)}', '${parsedExercises}', '${safeString(planAuthor)}', '${safeString(userEmail)}', ${Number(difficulty) || 1})
            RETURNING *
        `;

        const { data, error } = await supabase.rpc('execute_sql', { query_text: query });
        if (error) {
            console.error("RPC error: ", error.message);
            return res.status(400).json({ error: error.message });
        }

        const responseData = (data && data.length > 0) ? data[0] : { message: "Success but no data returned" };
        res.json(responseData);
    } catch (err) {
        console.error("Server error: ", err.message);
        res.status(500).json({ error: "Server crashed", details: err.message });
    }
});

// DELETE PLAN BY ID
router.delete("/delete/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .rpc('execute_sql', {
                query_text: `DELETE FROM plans WHERE id = ${id} RETURNING *`
            });
        if (error) {
            return res.status(400).json({ error: error.message });
        }
        if (!data || data.length === 0) {
            return res.status(404).json({ message: 'Plan not found.' });
        }
        res.json(data[0]);
    } catch (err) {
        console.error("Server error: ", err.message);
        res.status(500).json({ error: "Server crashed", details: err.message });
    }
});

// EDIT PLAN
router.put("/edit/:id", async (req, res) => {
    console.log(req.body);
    try {
        const {title, description, image, exerciseIds, author, email, difficulty} = req.body;
        const planId = req.params.id;
        const safeString = (str) => str ? String(str).replace(/'/g, "''") : '';

        const query = `
            UPDATE plans
            SET title = '${safeString(title)}', description = '${safeString(description)}', image = '${safeString(image)}',
            exercise_ids = '${exerciseIds}', difficulty = ${Number(difficulty) || 1}
            WHERE id = ${planId}
            RETURNING *
        `;

        const { data, error } = await supabase.rpc('execute_sql', { query_text: query });
        if (error) {
            console.error("RPC error: ", error.message);
            return res.status(400).json({ error: error.message });
        }

        const responseData = (data && data.length > 0) ? data[0] : { message: "Success but no data returned" };
        res.json(responseData);
    } catch (err) {
        console.error("Server error: ", err.message);
        res.status(500).json({ error: "Server crashed", details: err.message });
    }
});

export default router;