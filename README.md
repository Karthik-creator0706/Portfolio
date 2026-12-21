# Karthikeyaan — Developer Portfolio

My personal portfolio website. It shows who I am, what I can build and the projects I have worked on.

I'm a **Full-Stack Developer** with strong skills in the MERN stack and working experience in Java and Python full-stack development.

## What's inside

- **About** — a short introduction, location and contact links
- **Education** — my degree and what I studied
- **Skills** — frontend, backend, database, tools, AI tools and hosting skills, each with an icon
- **Experience** — my work history
- **Portfolio** — my projects, grouped into Web Applications, Full-Stack Applications and Client Works
- **Contact** — a contact form that sends messages straight to my email

## Features

- Light and dark mode
- Fully responsive: works on phones, tablets and desktops
- Interactive 3D background built with Three.js
- Smooth animations and a custom loading screen
- Working contact form (EmailJS)
- All text, skills and projects live in simple JSON files, so the content can be updated without touching the code

## Built with

| Area | Tools |
|---|---|
| Framework | React 18, Vite |
| Styling | Sass, Bootstrap 5, React Bootstrap |
| 3D and effects | Three.js, Swiper |
| Icons | Font Awesome, PrimeIcons |
| Contact form | EmailJS |
| Hosting | Vercel |

## Run it on your computer

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
# 1. Install the packages
npm install

# 2. Start the development server
npm run dev
```

Then open the address shown in the terminal (usually http://localhost:5173).

### Other commands

| Command | What it does |
|---|---|
| `npm run build` | Builds the final website into the `dist` folder |
| `npm run preview` | Opens the built website locally to check it |
| `npm run lint` | Checks the code for common mistakes |

## Updating the content

All the content is in `public/data`:

| File | What it controls |
|---|---|
| `profile.json` | Name, photo, roles and availability status |
| `settings.json` | Theme, colours and general site settings |
| `sections.json` | Which pages appear on the site and in what order |
| `sections/cover.json` | About me text and contact links |
| `sections/education.json` | Education |
| `sections/skills.json` | Skills and the skill cards |
| `sections/experience.json` | Work experience |
| `sections/portfolio.json` | Projects |
| `sections/contact.json` | Contact form and contact details |

Images are in `public/images`.

To hide a page, remove it from `sections.json`. Its content file can stay, so the page is easy to bring back later.

## Deployment

The site is deployed on **Vercel**. The settings are in `vercel.json`: Vercel runs `npm run build` and publishes the `dist` folder.

## Credits

Built on top of the open-source [React Portfolio Template](https://github.com/ryanbalieiro/react-portfolio-template) by Ryan Balieiro, used under the MIT License.

## License

MIT. See [LICENSE](LICENSE).
