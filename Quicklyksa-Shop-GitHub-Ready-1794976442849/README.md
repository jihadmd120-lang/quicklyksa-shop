# Quicklyksa Shop

Independent product directory and editorial buying guides for shoppers in Saudi Arabia (English & Arabic RTL, SAR / USD currency switching, Firebase Cloud Firestore sync, and Google Admin Portal authentication).

## Features
- **Bilingual Storefront Shell**: English (default) & العربية (`dir="rtl" lang="ar"`) toggle.
- **Catalog & Buying Guides**: Product listings (including Amazon.sa references) and 10 editorial buying guides with manufacturer specs comparisons.
- **Live Cloud Admin CMS**: Powered by Firebase Firestore + Firebase Authentication (Google Sign-In) so edits saved from the Admin Portal sync immediately for all visitors on Netlify without redeploying.

## Deploying to Netlify via GitHub (Automatic Builds)
1. Push this repository to GitHub (make sure `dist/` and `node_modules/` remain ignored via `.gitignore`).
2. In Netlify: **Add new site -> Import an existing project -> GitHub**, and select your repository.
3. Netlify reads `netlify.toml` automatically:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Add your live Netlify domain in **Firebase Console -> Authentication -> Settings -> Authorized domains**.

## Manual Static Deploy (Netlify Drop)
1. Run `npm install && npm run build` (or use the pre-built `dist/` folder from the exported ZIP).
2. Upload the `dist/` folder to Netlify.

## Local Development
```bash
npm install
npm run dev
```
Open http://localhost:3000.
