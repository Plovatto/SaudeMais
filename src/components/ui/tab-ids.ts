const safe = (value: string) => encodeURIComponent(value).replace(/%/g, '_');

export const tabId = (id: string, value: string) => `${id}-tab-${safe(value)}`;

export const panelId = (id: string, value: string) => `${id}-panel-${safe(value)}`;

export function tabOrder(tabsId: string) {
  return (from: string, to: string) => {
    const previous = document.getElementById(tabId(tabsId, from));
    const next = document.getElementById(tabId(tabsId, to));
    if (!previous || !next || previous === next) return 0;
    return previous.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1;
  };
}
