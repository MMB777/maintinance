// نسخة المتصفح: الإشعارات تصل لتطبيقات أندرويد فقط، والمتصفح يتحدث لحظيًا

export async function registerPush(): Promise<(() => void) | undefined> {
  return undefined;
}

export async function unregisterPush() {}

export function listenForeground(): () => void {
  return () => {};
}

export function onNotificationOpen(_open: (orderId: string) => void): () => void {
  return () => {};
}
