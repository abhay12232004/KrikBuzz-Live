export function logInfo(msg, meta) {
  const line = meta ? `${msg} ${JSON.stringify(meta)}` : msg;
  console.log(`[INFO] ${new Date().toISOString()} ${line}`);
}

export function logWarn(msg, meta) {
  const line = meta ? `${msg} ${JSON.stringify(meta)}` : msg;
  console.warn(`[WARN] ${new Date().toISOString()} ${line}`);
}

export function logError(msg, meta) {
  const line = meta ? `${msg} ${JSON.stringify(meta)}` : msg;
  console.error(`[ERROR] ${new Date().toISOString()} ${line}`);
}
