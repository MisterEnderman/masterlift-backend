import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { supabase } from './config/supabaseClient.js';
import planRoutes from './routes/planRoute.js';
import "dotenv/config"

const app = express();
app.use(cors());
app.use(express.json());

async function testSupabaseConnection() {
    try {
        console.log('Testing connection...');
        const { data, error } = await supabase.auth.getSession();
        if (error) {
            console.error('Connection Failed:', error.message);
        } else {
            console.log('Success! Connected to Supabase.');
            console.log('URL:', process.env.SUPABASE_URL); // רק לוודא שקרא נכון
        }
    } catch (err) {
        console.error('Unexpected Error:', err.message);
    }
}
testSupabaseConnection();


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Now running on port ${PORT}.`);
});

app.use("/api/plans", planRoutes);
