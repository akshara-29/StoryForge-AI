
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");

const authMessage = document.getElementById("authMessage");
const userEmail = document.getElementById("userEmail");
const logoutButton = document.getElementById("logoutButton");
const testBackendButton = document.getElementById("testBackendButton");
const backendMessage = document.getElementById("backendMessage");
const testStoriesButton = document.getElementById("testStoriesButton");
const storiesMessage = document.getElementById("storiesMessage");

// Switch to Login
loginTab.addEventListener("click", () => {
    loginForm.hidden = false;
    registerForm.hidden = true;

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    authMessage.textContent = "";
});

// Switch to Register
registerTab.addEventListener("click", () => {
    loginForm.hidden = true;
    registerForm.hidden = false;

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    authMessage.textContent = "";
});

// Register a new user
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    authMessage.textContent = "Creating your account...";

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                full_name: name
            },
            emailRedirectTo: "http://127.0.0.1:5500/frontend/index.html"
        }
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    registerForm.reset();

    if (data.session) {
        authMessage.textContent = "Account created successfully!";
    } else {
        authMessage.textContent =
            "Account created! Please check your email to confirm your account before logging in.";
    }
});

// Login an existing user
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    authMessage.textContent = "Logging in...";

    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    loginForm.reset();
});

// Display logged-in user's dashboard
function showDashboard(user) {
    authSection.hidden = true;
    dashboardSection.hidden = false;

    userEmail.textContent = "Logged in as: " + user.email;
}

// Display authentication screen
function showLogin() {
    dashboardSection.hidden = true;
    authSection.hidden = false;
}

// Check existing session
async function checkSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    if (data.session) {
        showDashboard(data.session.user);
    } else {
        showLogin();
    }
}

// Monitor login and logout changes
supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session) {
        showDashboard(session.user);
    } else {
        showLogin();
    }
});

// Logout
logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
    }
});

checkSession();
// Test frontend-backend authentication
testBackendButton?.addEventListener("click", async () => {
    backendMessage.textContent = "Connecting to backend...";

    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        backendMessage.textContent = "Please log in again.";
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:5000/api/protected",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${data.session.access_token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            backendMessage.textContent = result.error;
            return;
        }

        backendMessage.textContent =
            result.message + " User: " + result.user.email;

    } catch (error) {
        backendMessage.textContent =
            "Backend connection failed: " + error.message;
    }
});

testStoriesButton?.addEventListener("click", async () => {
    storiesMessage.textContent = "Testing Saved Stories API...";

    let storyId = null;

    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error || !data.session) {
            throw new Error("Please log in again.");
        }

        const token = data.session.access_token;

        const headers = {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        };

        const testStory = {
            title: "API Test Story",
            prompt: "A small test story for database verification",
            genre: "Fantasy",
            content: "This is a temporary test story."
        };

        // Create a story
        let response = await fetch("http://localhost:5000/api/stories", {
            method: "POST",
            headers: headers,
            body: JSON.stringify(testStory)
        });

        let result = await response.json();

        if (!response.ok) {
            throw new Error("Create failed: " + result.error);
        }

        storyId = result.story.id;

        storiesMessage.textContent = "Create successful. Testing retrieval...";

        // Retrieve stories
        response = await fetch("http://localhost:5000/api/stories", {
            headers: headers
        });

        result = await response.json();

        if (!response.ok || !result.stories.some(story => story.id === storyId)) {
            throw new Error("Retrieve test failed.");
        }

        storiesMessage.textContent = "Retrieval successful. Testing update...";

        // Update the test story
        response = await fetch(`http://localhost:5000/api/stories/${storyId}`, {
            method: "PUT",
            headers: headers,
            body: JSON.stringify({
                ...testStory,
                title: "Updated API Test Story"
            })
        });

        result = await response.json();

        if (!response.ok) {
            throw new Error("Update failed: " + result.error);
        }

        storiesMessage.textContent = "Update successful. Testing deletion...";

        // Delete the test story
        response = await fetch(`http://localhost:5000/api/stories/${storyId}`, {
            method: "DELETE",
            headers: headers
        });

        result = await response.json();

        if (!response.ok) {
            throw new Error("Delete failed: " + result.error);
        }

        storyId = null;

        storiesMessage.textContent =
            "All tests passed! Create, Retrieve, Update and Delete are working.";

    } catch (error) {
        if (storyId) {
            try {
                const { data } = await supabaseClient.auth.getSession();

                if (data.session) {
                    await fetch(`http://localhost:5000/api/stories/${storyId}`, {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${data.session.access_token}`
                        }
                    });
                }
            } catch (cleanupError) {
                console.error("Test cleanup failed:", cleanupError);
            }
        }

        storiesMessage.textContent = error.message;
        console.error(error);
    }
});
// STORYFORGE AI - MAIN DASHBOARD FUNCTIONALITY

const STORY_API = "http://localhost:5000/api/stories";

let currentStory = "";
let currentPrompt = "";
let currentGenre = "";

// Get the logged-in user's access token
async function getStoryToken() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        throw new Error("Please log in again.");
    }

    return data.session.access_token;
}

// Generate a story using real AI
document.getElementById("generateStoryBtn").addEventListener("click", async () => {
    const prompt = document.getElementById("storyPrompt").value.trim();
    const genre = document.getElementById("storyGenre").value;
    const message = document.getElementById("generationMessage");
    const button = document.getElementById("generateStoryBtn");

    if (!prompt) {
        message.textContent = "Please enter your story idea.";
        return;
    }

    try {
        button.disabled = true;
        message.textContent = "StoryForge AI is writing your story...";

        const token = await getStoryToken();

        const response = await fetch(`${STORY_API}/generate`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ prompt, genre })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Story generation failed.");
        }

        currentStory = result.story;
        currentPrompt = prompt;
        currentGenre = genre;

        const firstLine = currentStory
            .split("\n")
            .find(line => line.trim()) || "My Story";

        document.getElementById("storyTitle").value =
            firstLine.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim().slice(0, 150);

        document.getElementById("generatedStoryContent").textContent = currentStory;
        document.getElementById("generatedStorySection").hidden = false;

        message.textContent = "Your story has been generated successfully!";

    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

// Save the generated story to Supabase
document.getElementById("saveStoryBtn").addEventListener("click", async () => {
    const title = document.getElementById("storyTitle").value.trim();
    const message = document.getElementById("saveMessage");
    const button = document.getElementById("saveStoryBtn");

    if (!currentStory) {
        message.textContent = "Generate a story first.";
        return;
    }

    if (!title) {
        message.textContent = "Please enter a story title.";
        return;
    }

    try {
        button.disabled = true;
        message.textContent = "Saving your story...";

        const token = await getStoryToken();

        const response = await fetch(STORY_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                title,
                prompt: currentPrompt,
                genre: currentGenre,
                content: currentStory
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not save story.");
        }

        message.textContent = "Story saved successfully!";
        await loadSavedStories();

    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

// Copy the generated story
document.getElementById("copyStoryBtn").addEventListener("click", async () => {
    const message = document.getElementById("saveMessage");

    try {
        await navigator.clipboard.writeText(currentStory);
        message.textContent = "Story copied to clipboard!";
    } catch (error) {
        message.textContent = "Could not copy the story.";
    }
});

// Load saved stories from Supabase
async function loadSavedStories() {
    const list = document.getElementById("savedStoriesList");
    const message = document.getElementById("historyMessage");

    try {
        message.textContent = "Loading your stories...";

        const token = await getStoryToken();

        const response = await fetch(STORY_API, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not load stories.");
        }

        const stories = Array.isArray(result)
            ? result
            : result.stories || result.data || [];

        list.replaceChildren();

        if (stories.length === 0) {
            message.textContent = "You haven't saved any stories yet.";
            return;
        }

        message.textContent = `${stories.length} saved story/stories`;

        stories.forEach(story => {
            const card = document.createElement("article");
            const heading = document.createElement("h3");
            const genre = document.createElement("p");
            const content = document.createElement("p");
            const deleteButton = document.createElement("button");

            heading.textContent = story.title;
            genre.textContent = `Genre: ${story.genre}`;
            content.textContent = story.content;
            content.className = "saved-story-content";

            deleteButton.textContent = "Delete Story";
            deleteButton.dataset.storyId = story.id;
            deleteButton.className = "delete-story-btn";

            card.append(heading, genre, content, deleteButton);
            list.appendChild(card);
        });

    } catch (error) {
        message.textContent = error.message;
    }
}

// Delete a saved story
document.getElementById("savedStoriesList").addEventListener("click", async (event) => {
    const button = event.target.closest(".delete-story-btn");

    if (!button) return;

    if (!confirm("Are you sure you want to delete this story?")) return;

    try {
        button.disabled = true;

        const token = await getStoryToken();

        const response = await fetch(
            `${STORY_API}/${button.dataset.storyId}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not delete story.");
        }

        await loadSavedStories();

    } catch (error) {
        document.getElementById("historyMessage").textContent = error.message;
        button.disabled = false;
    }
});

// Refresh saved stories
document.getElementById("refreshStoriesBtn").addEventListener("click", loadSavedStories);