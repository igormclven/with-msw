export function ConfigurationScreen({ message }: { message: string }) {
  return (
    <main className="configuration-screen">
      <div className="configuration-card">
        <span className="eyebrow">Mock Service Worker</span>
        <h1>The demo needs MSW to run.</h1>
        <p>{message}</p>
        <p>
          Enable <code>NEXT_PUBLIC_ENABLE_MSW_MOCK=true</code>, reinstall dependencies if needed,
          and restart the server.
        </p>
      </div>
    </main>
  );
}
