# Kamogelo Mosia: portfolio

> **This page now lives at [afroflix.site/portfolio](https://afroflix.site/portfolio)**, in the [Video-Site](https://github.com/kamogelomosiah-code/Video-Site) repository (folder `portfolio/`). Make changes there; this repository is kept only for its history and the old Render service.

A simple one-page site about me: who I am, my projects, my experience and education, and how to reach me.
It has a small chat where visitors can ask short questions about me.

**Stack:** React + Vite + Tailwind (Material 3 colours, light and dark), with a small Express server.

## What's on the page

- **Hero:** name, role, a short intro, and buttons to chat, email or open GitHub.
- **About:** availability and skills.
- **Projects:** only live projects, listed in `me.json` (right now just [AfroFlix](https://afroflix.site)).
- **Experience & education**
- **Contact:** email and phone.
- **Ask me** (bottom right): a chat that gives short, simple answers.

## The chat

- With `HF_TOKEN` set, answers come from a small open model on Hugging Face (`meta-llama/Llama-3.2-3B-Instruct`, with `Qwen/Qwen2.5-7B-Instruct` as a backup). The model only gets the facts in `me.json` and is told to answer in one to three sentences.
- Without the token, or if Hugging Face doesn't answer, the server gives simple built-in answers. With no connection at all, the page answers by itself.
- Limited to 15 messages a minute per visitor.

## Edit my details

Everything about me is in **`me.json`** (name, intro, links, projects, experience, education, skills). Change it, push, and the site and the chat both use the new details.

## Settings

| Setting | What it does |
|---|---|
| `HF_TOKEN` | Hugging Face token for the chat. Create a free one at huggingface.co/settings/tokens and tick "Make calls to Inference Providers" |
| `HF_MODEL` | Optional: a different chat model |
| `GITHUB_USER` | Optional: whose GitHub repos to list (default `kamogelomosiah-code`) |

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

## Deploy on Render

`render.yaml` sets it up: build `npm install --include=dev && npm run build`, start `npm start`, health check `/api/health`. Add `HF_TOKEN` in the service's Environment settings to turn on the AI chat.
