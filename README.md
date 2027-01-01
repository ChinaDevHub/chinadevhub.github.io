# chinadevhub.github.io

Portfolio skeleton: Vite, TypeScript, Three.js. Every 3D object, shader and sound is generated in code.

```sh
npm install
npm run dev      # http://localhost:5173  (add #skip to jump past the intro)
npm run build    # output in dist/
```

- **All text lives in `src/content.ts`** (EN + AZ). Nothing else has to change to fill in your details.
- Project images: put files in `public/work/` and set `image: '/work/name.webp'`.
- Contact form: set `site.email`. It opens the visitor's mail app, because GitHub Pages has no backend.
- `src/gl/` 3D scene · `src/ui/` interface · `src/style.css` styles and colour tokens.

Deployment: `.github/workflows/deploy.yml` publishes every push to `main`.
In the repository settings, set **Pages → Source** to **GitHub Actions** once.
