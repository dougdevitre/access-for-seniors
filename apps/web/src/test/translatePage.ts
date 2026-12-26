/**
 * Does to the page what a browser's own translation does, such as Google Translate in Chrome: it swaps each piece
 * of text for <font> elements. People who read neither English nor Spanish may use this site that way.
 *
 * React still holds on to the old pieces of text. When words change later, it can only show the new ones if they
 * are alone in an element of their own, as in <span>{name}</span>.
 */
export function translatePage(): void {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const pieces: Text[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (text.data.trim() && !text.parentElement!.closest("font")) pieces.push(text);
  }
  for (const text of pieces) {
    const outer = document.createElement("font");
    const inner = outer.appendChild(document.createElement("font"));
    inner.textContent = text.data;
    text.replaceWith(outer);
  }
}
