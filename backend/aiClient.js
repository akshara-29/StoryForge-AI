
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const Groq = require("groq-sdk");

if (!process.env.GROQ_API_KEY) {
    throw new Error("Groq API key is missing from .env");
}

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

module.exports = groq;
