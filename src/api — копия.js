// api.js
// Базовый адрес API — берём IP/хост текущего окна + порт бекенда
const API_PORT = 8000;
export const API_BASE = `http://${window.location.hostname}:${API_PORT}`;

// === Запросы ===
export async function fetchStocks(apiKey) {
  const res = await fetch(`${API_BASE}/stocks?api_key=${apiKey}`);
  if (!res.ok) throw new Error("Ошибка получения остатков");
  return res.json();
}

export async function fetchSales(apiKey) {
  const res = await fetch(`${API_BASE}/sales?api_key=${apiKey}`);
  if (!res.ok) throw new Error("Ошибка получения продаж");
  return res.json();
}

// Пример для артикулов WB
export async function fetchRoots(apiKey) {
  const res = await fetch(`${API_BASE}/api/wb/roots?api_key=${apiKey}`);
  if (!res.ok) throw new Error("Ошибка получения рут-артикулов");
  return res.json();
}

export async function fetchArticleDetails(rootArticle, apiKey) {
  const res = await fetch(`${API_BASE}/api/wb/article/${rootArticle}?api_key=${apiKey}`);
  if (!res.ok) throw new Error("Ошибка получения деталей артикула");
  return res.json();
}
