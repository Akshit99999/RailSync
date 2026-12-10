/**
 * Open-dialog layer stack.
 *
 * Every dialog registers a layer while it is open. Hooks that respond to
 * keyboard events (Escape/Tab) check whether their layer is the topmost one,
 * so stacked dialogs (e.g. the boarding pass over the cart drawer) do not all
 * react to a single keypress.
 */
const layers = [];

export function pushLayer(id) {
  if (!layers.includes(id)) layers.push(id);
  return () => {
    const index = layers.indexOf(id);
    if (index !== -1) layers.splice(index, 1);
  };
}

export function isTopLayer(id) {
  return layers.length > 0 && layers[layers.length - 1] === id;
}
