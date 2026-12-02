async function loadJson(file) {
  const res = await fetch(new URL(`./${file}`, import.meta.url));
  if (!res.ok) throw new Error(`Failed to load ${file}`);
  return res.json();
}

export const [GAME_CONFIG, ITEMS_DATA, SKILLS_DATA, RECIPES_DATA, MASTERY_DATA] = await Promise.all([
  loadJson('gameConfig.json'),
  loadJson('items.json'),
  loadJson('skills.json'),
  loadJson('recipes.json'),
  loadJson('mastery.json')
]);