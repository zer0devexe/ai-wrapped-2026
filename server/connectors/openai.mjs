import { checkApiKey, decode, makeConversation, makeMessage, records } from './index.mjs';

function activeMessages(mapping, currentNode) {
  if (currentNode != null && Object.hasOwn(mapping, currentNode) && mapping[currentNode]) {
    const branch = [];
    const seen = new Set();
    for (let id = currentNode; Object.hasOwn(mapping, id) && mapping[id] && !seen.has(id); id = mapping[id].parent) {
      seen.add(id);
      branch.push(mapping[id].message);
      if (mapping[id].parent == null) break;
    }
    return branch.reverse();
  }
  const childrenByParent = new Map();
  for (const [id, node] of Object.entries(mapping)) {
    if (!node) continue;
    const siblings = childrenByParent.get(node.parent) ?? [];
    siblings.push(id);
    childrenByParent.set(node.parent, siblings);
  }
  const root = Object.keys(mapping).find(id => mapping[id] && (mapping[id].parent == null || !Object.hasOwn(mapping, mapping[id].parent)));
  const branch = [];
  const seen = new Set();
  for (let id = root; id != null && Object.hasOwn(mapping, id) && mapping[id] && !seen.has(id);) {
    seen.add(id);
    const node = mapping[id];
    branch.push(node.message);
    const children = Array.isArray(node.children) && node.children.length ? node.children : childrenByParent.get(id) ?? [];
    id = children.findLast(child => Object.hasOwn(mapping, child) && !seen.has(child));
  }
  return branch;
}

export function parseOpenAIExport(rawData, accountId) {
  return records(decode(rawData), ['conversations']).filter(Boolean).map((item, index) => {
    const messages = item.mapping ? activeMessages(item.mapping, item.current_node) : item.messages ?? [];
    return makeConversation(item, messages.filter(Boolean).map(message => makeMessage(message)), accountId, 'chatgpt', index);
  }).filter(Boolean);
}

export function verifyOpenAIApiKey(apiKey, baseUrl) {
  return checkApiKey(apiKey, baseUrl, 'chatgpt', /^sk-[A-Za-z0-9_-]{10,}$/, key => ({ Authorization: `Bearer ${key}` }));
}
