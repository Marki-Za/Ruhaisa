const cache = new Map();
export async function loadData(name) {
  if (cache.has(name)) return cache.get(name);
  try {
    const response = await fetch(`data/${name}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    cache.set(name, data);
    return data;
  } catch (error) {
    throw new Error(`Не вдалося завантажити дані «${name}». Перевірте з’єднання або запустіть сайт через локальний сервер.`);
  }
}
