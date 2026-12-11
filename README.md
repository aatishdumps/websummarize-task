# Webpage Summarizer

Summarize a public webpage with Next.js, Cheerio, and Gemini 3.5 Flash-Lite.

## Local setup

1. Install Node.js 22 and run `npm ci`.
2. Create a Gemini API key. [Google AI Studio](https://aistudio.google.com/apikey)
3. Copy `.env.example` to `.env.local`, set `GEMINI_API_KEY`, and keep `.env.local` out of Git.
4. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push the project to GitHub and import it into Vercel using the **Next.js** preset.
2. Add `GEMINI_API_KEY` in the project's environment variables. [Vercel docs](https://vercel.com/docs/environment-variables)
3. Deploy. Redeploy after changing the key.

## Limits

Use trusted URLs. The server fetches the URL it receives, including destinations on its private network. The app sends extracted page text to Google and reads up to 2 MiB of HTML. Pages that require sign-in or JavaScript may provide little readable text. [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
