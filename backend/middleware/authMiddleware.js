
const { createClient } = require("@supabase/supabase-js");
const supabase = require("../supabaseClient");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                error: "Authentication token required"
            });
        }

        const token = authHeader.split(" ")[1];

        const { data, error } = await supabase.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                error: "Invalid or expired token"
            });
        }

        const userSupabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_PUBLISHABLE_KEY,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                },
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                    detectSessionInUrl: false
                }
            }
        );

        req.user = data.user;
        req.accessToken = token;
        req.supabase = userSupabase;

        next();

    } catch (error) {
        console.error("Authentication middleware error:", error);

        return res.status(500).json({
            error: "Authentication processing failed"
        });
    }
};

module.exports = authMiddleware;
