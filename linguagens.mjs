// Soma as linguagens dos repositórios públicos e desenha imagens/linguagens-*.svg. Roda toda semana em .github/workflows/linguagens.yml.
import { mkdirSync, writeFileSync } from "node:fs";

const DONO = process.env.GITHUB_REPOSITORY_OWNER ?? "pietrobellacosadev";
const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
const pega = async (url) => {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} em ${url}`);
  return r.json();
};

// shortcut: lê até 100 repositórios, paginar quando passar disso
const repos = (await pega(`https://api.github.com/users/${DONO}/repos?per_page=100`)).filter((r) => !r.fork && r.name !== DONO);
const FORA = ["Shell", "Dockerfile"];
const soma = {};
for (const linguagens of await Promise.all(repos.map((r) => pega(r.languages_url))))
  for (const [nome, bytes] of Object.entries(linguagens)) if (!FORA.includes(nome)) soma[nome] = (soma[nome] ?? 0) + bytes;
const lista = Object.entries(soma).sort((a, b) => b[1] - a[1]);
if (!lista.length) throw new Error("Nenhuma linguagem encontrada.");
const total = lista.reduce((t, [, b]) => t + b, 0);

const LINHA = 34, BARRA = 520;
const pct = (b) => ((b / total) * 100 < 0.1 ? "< 0,1%" : `${((b / total) * 100).toFixed(1).replace(".", ",")}%`);
const desenha = ({ texto, fraco, trilho, barra }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${lista.length * LINHA + 8}" role="img" aria-label="Linguagens: ${lista.map(([n, b]) => `${n} ${pct(b).replace("<", "menos de")}`).join(", ")}">
<style>
text { font: 600 15px system-ui, -apple-system, "Segoe UI", sans-serif; fill: ${texto}; }
.p { font-weight: 400; fill: ${fraco}; font-variant-numeric: tabular-nums; }
.b { transform-box: fill-box; transform-origin: left; animation: cresce .9s cubic-bezier(.2,.8,.2,1) backwards; }
@keyframes cresce { from { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .b { animation: none; } }
</style>
${lista.map(([nome, b], i) => {
  const y = i * LINHA + 4;
  return `<text x="0" y="${y + 20}">${nome}</text><rect x="130" y="${y + 9}" width="${BARRA}" height="12" rx="4" fill="${trilho}"/><rect class="b" style="animation-delay:${i * 70}ms" x="130" y="${y + 9}" width="${Math.max(4, (b / lista[0][1]) * BARRA).toFixed(1)}" height="12" rx="4" fill="${barra}"/><text class="p" x="760" y="${y + 20}" text-anchor="end">${pct(b).replace("<", "&lt;")}</text>`;
}).join("\n")}
</svg>
`;
mkdirSync("imagens", { recursive: true });
writeFileSync("imagens/linguagens-claro.svg", desenha({ texto: "#1f2328", fraco: "#59636e", trilho: "#eceef1", barra: "#a13fa6" }));
writeFileSync("imagens/linguagens-escuro.svg", desenha({ texto: "#f0f6fc", fraco: "#9198a1", trilho: "#21262d", barra: "#d58fd9" }));
console.log(lista.map(([n, b]) => `${n} ${pct(b)}`).join("\n"));
