import { initPage, loadPosts, showError } from './site.js';
import { postItem } from './cards.js';

async function main() {
  const main = document.getElementById('main');
  try {
    await initPage();
    const posts = await loadPosts();
    document.getElementById('posts').innerHTML = posts.length ? posts.map((p) => postItem(p, 2)).join('') : '<li class="py-5">No posts yet.</li>';
  } catch (err) {
    showError(main, err);
  }
}
main();
