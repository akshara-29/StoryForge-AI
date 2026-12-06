
const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const groq = require("../aiClient");
const router = express.Router();

const allowedGenres = [
    "Fantasy",
    "Mystery",
    "Adventure",
    "Romance"
];

router.use(authMiddleware);

// Generate a story using Groq AI
router.post("/generate", async (req, res) => {
    try {
        const { prompt, genre } = req.body;

        if (
            !prompt ||
            typeof prompt !== "string" ||
            !prompt.trim() ||
            prompt.length > 2000 ||
            !["Fantasy", "Mystery", "Adventure", "Romance"].includes(genre)
        ) {
            return res.status(400).json({
                error: "Please provide a valid prompt and genre."
            });
        }

        const completion = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content: "You are StoryForge AI, a creative fiction writer. Write original, engaging and well-structured stories. Give the story a suitable title and do not invent an existing published story."
                },
                {
                    role: "user",
                    content: `Write an original ${genre} story based on this idea: ${prompt.trim()}. Give it a title and a satisfying ending.`
                }
            ],
            temperature: 0.8,
            max_completion_tokens: 1500
        });

        const story = completion.choices[0]?.message?.content;

        if (!story) {
            throw new Error("The AI returned an empty response.");
        }

        res.json({
            message: "Story generated successfully",
            story: story,
            model: "openai/gpt-oss-20b",
            provider: "Groq"
        });

    } catch (error) {
        console.error("AI generation error:", error.message);

        res.status(500).json({
            error: "Story generation failed. Please try again."
        });
    }
});


// Get all stories belonging to the logged-in user
router.get("/", async (req, res) => {
    const { data, error } = await req.supabase
        .from("saved_stories")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        return res.status(500).json({
            error: "Unable to retrieve stories"
        });
    }

    res.json({
        stories: data
    });
});

// Save a new story
router.post("/", async (req, res) => {
    const { title, prompt, genre, content } = req.body;

    if (
        !title?.trim() ||
        !prompt?.trim() ||
        !content?.trim() ||
        !allowedGenres.includes(genre)
    ) {
        return res.status(400).json({
            error: "Please provide a valid title, prompt, genre and content"
        });
    }

    const { data, error } = await req.supabase
        .from("saved_stories")
        .insert({
            user_id: req.user.id,
            title: title.trim(),
            prompt: prompt.trim(),
            genre: genre,
            content: content.trim()
        })
        .select()
        .single();

    if (error) {
        return res.status(500).json({
            error: "Unable to save story"
        });
    }

    res.status(201).json({
        message: "Story saved successfully",
        story: data
    });
});

// Update an existing story
router.put("/:id", async (req, res) => {
    const { title, prompt, genre, content } = req.body;

    if (
        !title?.trim() ||
        !prompt?.trim() ||
        !content?.trim() ||
        !allowedGenres.includes(genre)
    ) {
        return res.status(400).json({
            error: "Please provide valid story details"
        });
    }

    const { data, error } = await req.supabase
        .from("saved_stories")
        .update({
            title: title.trim(),
            prompt: prompt.trim(),
            genre: genre,
            content: content.trim()
        })
        .eq("id", req.params.id)
        .select()
        .single();

    if (error) {
        return res.status(404).json({
            error: "Story not found or could not be updated"
        });
    }

    res.json({
        message: "Story updated successfully",
        story: data
    });
});

// Delete a story
router.delete("/:id", async (req, res) => {
    const { data, error } = await req.supabase
        .from("saved_stories")
        .delete()
        .eq("id", req.params.id)
        .select("id")
        .single();

    if (error || !data) {
        return res.status(404).json({
            error: "Story not found or could not be deleted"
        });
    }

    res.json({
        message: "Story deleted successfully"
    });
});

module.exports = router;
