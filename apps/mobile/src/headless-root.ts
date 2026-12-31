import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { vi } from 'vitest';

/**
 * A React root for tests whose native components are all mocked. No host element is ever
 * rendered, so React DOM only needs somewhere to attach. Undo it with `vi.unstubAllGlobals()`.
 */
export function createHeadlessRoot() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const document = {
    nodeType: 9, activeElement: null, defaultView: { HTMLIFrameElement: class {} },
    addEventListener() {}, removeEventListener() {},
  };
  vi.stubGlobal('document', document);
  vi.stubGlobal('window', document.defaultView);
  const root = createRoot({
    nodeType: 1, nodeName: 'DIV', tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: document,
    addEventListener() {}, removeEventListener() {},
  } as unknown as HTMLElement);
  return { render: root.render.bind(root), unmount: () => act(() => root.unmount()) };
}
