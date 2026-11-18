# Quicklyksa Shop - Deployment & Netlify Guide 🇸🇦

Deployable e-commerce and affiliate deal portal customized for Saudi Arabia (SAR Currency).

## 🚀 How to Deploy on Netlify (2 Easy Ways)

### Option 1: Netlify Drop (Instant, No Terminal / No Coding Needed)
1. In this project folder, there is a pre-built ready-to-deploy **`dist`** folder.
2. Go to **[https://app.netlify.com/drop](https://app.netlify.com/drop)** in your browser.
3. **Drag and drop the `dist` folder** directly into the Netlify Drop box.
4. Your website will be live in 10 seconds! All product images (`/images/...`), Saudi Riyal pricing, Amazon & Noon links, and SPA routing will work 100% out of the box!

### Option 2: Git / GitHub Deployment (Continuous Deployment)
1. Push this repository to GitHub or GitLab.
2. In Netlify, click **"Add new site" -> "Import an existing project"**.
3. Select your repository. Netlify will automatically detect:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Click **Deploy**. Netlify will build and deploy the site automatically.

## 💻 Local Development
```bash
npm install
npm run dev
```
Visit http://localhost:3000 to preview the website and manage deals in the admin portal.

## 🛠 Rebuilding Static Assets
Whenever you make changes to products or code:
```bash
npm run build
```
The output will be placed in `dist/`.
