import "server-only";
export async function getPublicBootstrap() {
  const base = (process.env.BACKEND_URL || "http://127.0.0.1:4100").replace(
    /\/$/,
    "",
  );
  try {
    const responses = await Promise.all(
      ["/catalog", "/config"].map((path) =>
        fetch(`${base}/api/v1${path}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(2500),
        }),
      ),
    );
    if (responses.some((r) => !r.ok)) return null;
    const [catalog, config] = await Promise.all(responses.map((r) => r.json()));
    return { catalog, config };
  } catch {
    return null;
  }
}
