// Actualiza las secciones STATS y PROJECTS del README con tus repos reales.
// Uso: node update-readme.mjs   (Node 20+, sin dependencias)
import fs from "node:fs";

const USER = "abc-ale";
const AVATAR =
  "https://avatars.githubusercontent.com/u/281316780?u=5b6134ec670b72ce7ccb7ec982682db76ac754a9&v=4";
const FEATURED = 3; // repos que salen en la imagen de GitSkins
const CARDS = 6; // repos extra en tarjetas de texto

const headers = {
  "User-Agent": "readme-updater",
  Accept: "application/vnd.github+json",
  ...(process.env.GITHUB_TOKEN && {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  }),
};

const gh = async (path) => {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
};

const replaceBlock = (text, name, content) =>
  text.replace(
    new RegExp(`<!--${name}:START-->[\\s\\S]*?<!--${name}:END-->`),
    `<!--${name}:START-->\n${content}\n<!--${name}:END-->`
  );

const user = await gh(`/users/${USER}`);
const all = await gh(`/users/${USER}/repos?per_page=100&type=owner&sort=pushed`);

// Solo repos propios, sin forks, sin archivados y sin el repo del perfil
const repos = all
  .filter((r) => !r.fork && !r.archived && r.name !== USER)
  .sort(
    (a, b) =>
      b.stargazers_count - a.stargazers_count ||
      new Date(b.pushed_at) - new Date(a.pushed_at)
  );

const stars = all.reduce((sum, r) => sum + r.stargazers_count, 0);

// ---- STATS ----
const stat = (n, label) =>
  `<td width="25%" align="center"><strong>${n}</strong><br /><sub>${label}</sub></td>`;
const statsBlock = `<table width="100%">
<tr>
${stat(user.public_repos, "Repositories")}
${stat(stars, "Stars")}
${stat(user.followers, "Followers")}
${stat(user.following, "Following")}
</tr>
</table>`;

// ---- PROJECTS ----
const featured = repos.slice(0, FEATURED);
const rest = repos.slice(FEATURED, FEATURED + CARDS);

const imgUrl = (mode) =>
  "https://www.gitskins.com/api/section/projects?" +
  new URLSearchParams({
    username: USER,
    theme: "github-dark",
    avatar: AVATAR,
    repos: featured.map((r) => r.full_name).join(","),
    v: "recruiter-projects-1",
    mode,
  }).toString();

const featuredBlock = `<picture>
  <source media="(prefers-color-scheme: light)" srcset="${imgUrl("light")}" />
  <img src="${imgUrl("dark")}" width="100%" alt="Selected projects" />
</picture>`;

const card = (r) =>
  `<td width="33%" valign="top"><h3><a href="${r.html_url}">${r.name}</a></h3><p>${
    r.description ?? "A selected public project."
  }</p><p><sub>${r.language ?? "—"} · ⭐ ${r.stargazers_count}</sub></p></td>`;

const rows = [];
for (let i = 0; i < rest.length; i += 3) {
  rows.push(`<tr>\n${rest.slice(i, i + 3).map(card).join("\n")}\n</tr>`);
}
const cardsBlock = rows.length
  ? `<table width="100%">\n${rows.join("\n")}\n</table>`
  : "";

const projectsBlock = `${featuredBlock}\n\n${cardsBlock}`;

// ---- Escribir README ----
const file = "README.md";
const original = fs.readFileSync(file, "utf8");
let updated = replaceBlock(original, "STATS", statsBlock);
updated = replaceBlock(updated, "PROJECTS", projectsBlock);

if (updated !== original) {
  fs.writeFileSync(file, updated);
  console.log("README actualizado");
} else {
  console.log("Sin cambios");
}
