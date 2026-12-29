let registered = false;

export async function register() {
  if (registered) return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PUBLIC_ENABLE_MSW_MOCK !== "true") return;

  const { server } = await import("./mocks/server");
  server.listen({ onUnhandledFrame: "bypass" });
  registered = true;
}
